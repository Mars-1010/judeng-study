(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // project/round.js
  var require_round = __commonJS({
    "project/round.js"(exports, module) {
      "use strict";
      var names = ["\u62AB\u8428", "\u6C49\u5821", "\u85AF\u6761", "\u751C\u751C\u5708", "\u6C7D\u6C34", "\u66F2\u5947", "\u9E21\u817F", "\u7CD6\u679C"];
      function dice(seed) {
        let v = seed >>> 0;
        return (n) => {
          v = Math.imul(v, 1664525) + 1013904223 >>> 0;
          return Math.floor(v / 4294967296 * n);
        };
      }
      function orderOf(seed, i) {
        const r = dice(seed ^ Math.imul(i + 7, 1199540897));
        const first = [0, 2, 3, 1][r(4)], a = r(8), b = (a + 1 + r(7)) % 8;
        return i === 0 ? [first, first, first] : i === 1 ? [1, 2, 4] : i === 2 ? [3, 5, 3] : i % 4 === 0 ? [a, a, a] : i % 3 === 0 ? [a, b, a] : [a, b, r(8)];
      }
      function mix(items, r) {
        for (let i = items.length - 1; i > 0; i--) {
          const j = r(i + 1), q = items[j];
          items[j] = items[i];
          items[i] = q;
        }
        return items;
      }
      function makeSpots(order, seed, round, shuffle) {
        const r = dice(seed ^ Math.imul(round + 29, 16311971) ^ Math.imul(shuffle + 1, 9753887));
        const spots = [], busy = round >= 2, rows = busy ? 4 : 3, cols = 5;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          spots.push({
            x: 51 + i * 72 + (r(13) - 6) + (j % 2 ? 4 : -4),
            y: (j + 0.5 + (r(15) - 7) * 0.01) / rows,
            tilt: (r(61) - 30) * 0.013,
            diameter: (busy ? 67 : 76) + r(11),
            z: r(100)
          });
        }
        const slots = mix(spots.map((_, i) => i), r), forced = {};
        for (let i = 0; i < 3; i++) forced[slots[i]] = order[i];
        let extra = 0;
        for (let i = 0; i < spots.length; i++) {
          let k = forced[i];
          if (k === void 0) {
            k = r(8);
            if (order.includes(k) && (round === 0 || extra++ > 0)) k = [0, 1, 2, 3, 4, 5, 6, 7].filter((v) => !order.includes(v))[r(8 - new Set(order).size)];
          }
          Object.assign(spots[i], { k, id: i, gone: false });
        }
        return spots.sort((a, b) => a.z - b.z);
      }
      function schedule(seed) {
        const r = dice(seed ^ 1729784);
        let out = [], time = 0, n = 0;
        while (time < 3e4) {
          let safe = n === 0 ? 4400 : 2200 + 200 * r(7), warn = n <= 1 ? 880 : n <= 3 ? 740 : 640, peek = 820 + r(4) * 150;
          const fake = n === 1 || n > 1 && r(3) === 1;
          out.push({ name: "teach", from: time, end: time + safe, bluff: fake ? time + Math.min(safe - 700, 1e3 + 200 * r(5)) : -1 });
          time += safe;
          for (const [name, duration] of [["warning", warn], ["watch", peek], ["turn", 440]]) {
            out.push({ name, from: time, end: time + duration, bluff: -1 });
            time += duration;
          }
          n++;
        }
        return out;
      }
      var Round = class {
        constructor(seed, emit) {
          this.seed = seed;
          this.emit = emit || function() {
          };
          this.events = schedule(seed);
          this.pos = 0;
          this.time = 0;
          this.score = 0;
          this.meals = 0;
          this.strikes = 0;
          this.streak = 0;
          this.bites = 0;
          this.shuffleCount = 0;
          this.nextShuffle = 0;
          this.held = false;
          this.end = null;
          this.frozen = 0;
          this.round = 0;
          this.since = 0;
          this.deal();
        }
        get moment() {
          return this.events[this.pos];
        }
        get ready() {
          return this.have.every(Boolean);
        }
        get eating() {
          return this.held && this.ready && this.moment.name !== "watch" && !this.end && !this.frozen;
        }
        get needed() {
          return this.order.filter((x, i) => !this.have[i]);
        }
        deal() {
          this.order = orderOf(this.seed, this.round);
          this.have = [false, false, false];
          this.mouth = 0;
          this.held = false;
          this.since = this.time;
          this.food = makeSpots(this.order, this.seed, this.round, 0);
          this.shuffleCount = 0;
          this.nextShuffle = 0;
        }
        choose(item) {
          if (this.end || this.frozen || this.ready || !item || item.gone || !this.food.includes(item)) return false;
          const slot = this.order.findIndex((v, i) => v === item.k && !this.have[i]);
          if (slot < 0) {
            this.emit("miss", { item });
            return false;
          }
          this.have[slot] = true;
          item.gone = true;
          this.since = this.time;
          this.emit("pick", { item, slot, full: this.ready });
          return true;
        }
        shuffle() {
          if (this.end || this.frozen || this.ready || this.time < this.nextShuffle) return false;
          this.nextShuffle = this.time + 650;
          const slots = makeSpots(this.order, this.seed, this.round, ++this.shuffleCount), r = dice(this.seed + this.round * 33879 + this.shuffleCount * 47);
          const live = mix(this.food.filter((o) => !o.gone), r);
          this.food = live.map((old, i) => Object.assign({}, slots[i], { k: old.k, id: old.id, ox: old.x, oy: old.y }));
          this.emit("mix");
          return true;
        }
        down() {
          if (this.end || this.frozen || this.held) return;
          if (!this.ready) {
            this.emit("need", { k: this.needed[0] });
            return;
          }
          this.held = true;
          if (this.moment.name === "watch") this.catch();
        }
        up() {
          if (this.held && this.moment.name === "warning") this.emit("dodge");
          this.held = false;
        }
        catch() {
          this.held = false;
          this.strikes++;
          this.streak = 0;
          this.frozen = 1340;
          this.emit("catch", { n: this.strikes });
        }
        consume() {
          const index = Math.floor(this.mouth / 400) - 1, k = this.order[index];
          this.score += 10;
          this.bites++;
          this.emit("bite", { index, k });
          if (index === 2) {
            this.meals++;
            this.streak++;
            let bonus = Math.min(5, this.streak) * 20;
            this.score += bonus;
            this.emit("combo", { bonus, n: this.streak });
            this.round++;
            this.deal();
          }
        }
        finish(reason) {
          this.end = reason;
          this.held = false;
          this.emit("end", { reason });
        }
        advance(ms) {
          if (this.end || !(ms > 0) || !Number.isFinite(ms)) return;
          let left = ms;
          while (left > 0 && !this.end) {
            if (this.frozen > 0) {
              let d = Math.min(this.frozen, left);
              this.frozen -= d;
              left -= d;
              if (!this.frozen) {
                if (this.strikes === 2) {
                  this.finish("caught");
                  return;
                }
                this.emit("reprieve");
              }
              continue;
            }
            let eating = this.eating;
            const boundary = this.moment.end, next = Math.min(3e4 - this.time, boundary - this.time, eating ? 400 - this.mouth % 400 : Infinity, left);
            this.time += next;
            if (eating) this.mouth += next;
            left -= next;
            if (eating && this.mouth % 400 === 0) this.consume();
            if (this.time >= 3e4) {
              this.finish("bell");
              return;
            }
            if (this.time === boundary) {
              this.pos++;
              const p = this.moment.name;
              if (p === "warning") this.emit("alert");
              if (p === "watch" && this.held) this.catch();
            }
          }
        }
      };
      module.exports = { Round, names, orderOf, makeSpots, schedule };
    }
  });

  // project/layouts.js
  var require_layouts = __commonJS({
    "project/layouts.js"(exports, module) {
      "use strict";
      module.exports = {
        "6": [
          "351.4.15.24.53.0.230.142.0|002704266456837713",
          "0420.2.03.24.451.35.53.1.1|000314320447865526",
          "24.15.4.23.5.1.03102.05.34|666671350836028147",
          "53.35.24.1.0512.0.43.240.1|444387247625701106",
          "14.1.05.5.0.432.24.231.350|575786050617282348",
          "3.140.5.43.2.15.25.042.031|171738815680347256",
          "1.45.25.04201.13.2.3.03.54|333374250346718812",
          "43.1.15.2.2402.04.351.03.5|444570534607261628",
          "24.2.0.03.35.5.14.43120.15|777680713430627458",
          "25.0.34.0.1321.45.5.240.13|484447205728056137",
          "4.25.2.13.351.032.140.54.0|414716346075532568",
          "34.1.05201.15.24.03.4.23.5|222257340123857046",
          "13.2.04.15.230.0.5.451.342|404802458721837736",
          "25.14.1.452.2401.53.3.03.0|444781312403503567",
          "251.1.04.03.45.2.34.5.1302|883826304260014758",
          "15.340.1.5.23.24.432.0.051|118175654646080328",
          "2.04.5.450.03.3521.13.24.1|535325701436174658",
          "4510.13.54.2.25.13.0.3.042|000158061572824438",
          "23.350.13.4.24.051.5.042.1|151567125800247734",
          "2.152.54.03.340.15.2.4.031|151250168884334427",
          "531.4.13.24.0.250.05.3.142|002802738581356645",
          "150.23.0.4312.54.0.34.2.15|333080481613746025",
          "03.0.1.23.1.54.4512.35.240|666248365850770318",
          "04.1301.13.0.452.24.5.3.25|121110327540584468",
          "53.041.24.4.352.2.03.150.1|117182237670440645",
          "230.4.14.5.05.04.13.3.2512|888086024503467125",
          "4520.23.051.24.0.53.1.34.1|000132257041537268",
          "2310.04.25.3.0.1.45.53.142|000851048286712637",
          "2.04.1.251.432.5.130.35.04|336237576440418618",
          "5.1.3.24.430.24.0521.13.05|686086354357441627",
          "4.23.5.04.132.3501.14.0.25|555376450364118428",
          "0.24.1.43.34.13.5.0521.250|778718608527341435",
          "051.5.250.23.43.0.1.34.142|020212580678384734",
          "04.3.431.150.532.05.2.1.24|242413278463550308",
          "230.15.34.0.1.241.452.0.53|056665221810845037",
          "53.25.452.1.0.3.14.2301.04|777846372681220105",
          "532.34.4.150.1.24.031.05.2|060615083461253737",
          "532.43.14.250.1.2.04.3.051|003053886231172648",
          "531.4.04.13.2402.3.05.15.2|442461248706730035",
          "0.35210.23.04.4.13.24.5.15|111261583012578346",
          "4520.241.03.1.05.3.23.5.14|000162404725618813",
          "2.5401.032.25.04.35.1.4.13|111428162583023547",
          "54.3.1.4.031.15.23.24.0520|888486475051624037",
          "5.2.3.15.031.430.05.24.142|454526358403687718",
          "23.0.04.1.45.35.1.542.2310|808508362187774245",
          "23.1.25.351.03.04.5.1402.4|775740273043132658",
          "25.24.1.0.53.13.45120.04.3|666520406171736458",
          "03.4.140.04.5.231.152.35.2|223021355657604768"
        ],
        "7": [
          "4512.03.24.640.53.35.1.26.0.16|000967203327913845514",
          "13.24.05.641.13.05.5.362.260.4|313190437048787258256",
          "261.032.1.25.150.04.36.64.4.53|031116990764435402578",
          "251.630.5.15.06.062.34.24.13.4|003802311685415745679",
          "140.23.351.16.64.2.052.56.0.43|032227664370941081956",
          "642.26.15.04.3.451.0.560.23.13|001807713536752925489",
          "4320.541.03.64.25.26.1.15.36.0|000452820935811731647",
          "130.16.35.4.05.261.04.632.2.54|070724609245783691515",
          "63.462.1.03.5.25.0410.15.24.36|666367209031195818457",
          "24.562.1.25.63.43.05.0.1601.34|818148673012836590945",
          "5.03.1.34.45.231.250.16.062.64|568881665317974042539",
          "651.13.24.06.350.13.542.2.0.46|040461501534826923967",
          "1.16.25.53.4602.651.34.04.03.2|444782495113526053867",
          "15.26.0.5320.14.03.46.341.6.25|333195752300946747168",
          "13.03.16.042.4.5.64.25.2510.36|878578021389016332946",
          "05.34.15.13.23.062.4.640.2.561|595972394581347070216",
          "13.651.04.2.240.362.45.13.06.5|110715075884352446269",
          "34.061.5.230.25.14.062.6.45.13|161673469330518905248",
          "4.13.24.03.15.3.64.2510.062.56|774713879842689026135",
          "04.25.4.3.03.13.652.260.14.561|616769791084579028345",
          "25.53.16.06.4.1.23.641.05.3420|979749068391082162357",
          "1401.03.26.25.63.142.5.46.35.0|050570201493851427368",
          "04.65.431.340.15.2.1.06.562.23|224269393007381871458",
          "231.46.05.14.5.3402.15.03.6.26|555270073601935189246",
          "05.0.54.26.46.64.1.132.3501.23|880812076879937452534",
          "4.2.64.25.16.16.05.032.341.530|797986391736280245845",
          "342.2.53.05.2.651.130.14.06.46|066223865537059789014",
          "13.56.3402.05.15.2.26.64.0.431|222386257979004191634",
          "03.54.26.1.041.462.65.2.13.350|409991664518083452257",
          "05.35.24.43.132.561.260.1.0.64|434136249296550015768",
          "54.23.26.3.6512.16.150.4.03.04|446456209148625079138",
          "2.251.36.032.540.46.13.15.0.64|117476133260344859925",
          "1.26.2.531.140.052.43.34.06.65|334037664758451991825",
          "15.350.0321.54.64.2.13.2.06.46|222576160123081493489",
          "13.5.36.24.6.2502.03.46.041.15|555863850987230619247",
          "05.160.46.23.65.0421.1.23.5.34|555379291371014256048",
          "631.5.25.23.04.450.16.062.14.3|006807763273945551248",
          "360.4.23.1.24.05.05.14.631.562|090982824793856056147",
          "26.13.54.25.1520.0.041.36.4.63|443402636162845790719",
          "6.45.53.140.05.261.24.3.13.062|339431662145995805278",
          "452.06.1.2.54.63.34.051.230.16|070748039271885651946",
          "06.6.5.13.34.04.250.162.431.25|696290567770148453838",
          "3421.230.1.45.0.14.63.56.26.05|000185350219147663978",
          "26.04.4.640.05.23.351.1.562.13|313431266849678005859",
          "03.24.34.651.05.26.5320.46.1.1|666150207463341257389",
          "25.630.35.1321.54.1.46.04.0.26|313120393547026184769",
          "3.052.460.24.23.651.14.5.13.06|151573416852360482929",
          "63.06.0.260.43.14.54.2.351.152|313012379998865480456"
        ],
        "8": [
          "241.453.07.152.6.760.17.2.06.5.3.34|003601bb1391a37252685548",
          "3.7.261.04.052.5.37.17.650.46.1.243|2b4448853982b39670b2a167",
          "04.053.45.2.761.1.27.3.17.5.360.642|11a17229a0abb063b4484568",
          "041.2.07.26.3.372.7.160.15.64.453.5|00780a99a8b54a2775331526",
          "1.3.27.34.0.053.4501.17.742.26.56.6|6565a64315706882398279ab",
          "1.0.673.04.741.15.350.562.2.3.26.47|22629b4b433504675167aa78",
          "6.172.35.37.4.2.54.760.1431.2.05.06|88818312731596467ab70b2a",
          "642.04.450.5.071.15.36.2.263.7.17.3|008078668b12124245a4359a",
          "3.5.74.07.34.26.05.1.4731.2.65.1602|88840b78224b33b56a59b16a",
          "16.3.1.54.45.7.27.36.25.6.0413.0720|abbbb6856aa0721a07943348",
          "6.05.34.4532.5.2.371.7.140.06.26.17|33362a358821981409ab667b",
          "163.0.45.2.5.24.3.37.06.17.750.6412|bbb095253b0706a79a881a24",
          "06.5.352.6713.14.2.76.3.07.150.24.4|333942372918096a806254ab",
          "0.17.56.45.052.3.241.2.673.7.14.360|434236476aa168819bb20b58",
          "570.26.67.4.35.3.2.063.142.1.05.741|007a02b271144a5788b3689b",
          "07.561.370.64.253.342.0.2.1.46.7.15|11b1844b2543995357020a26",
          "5.0712.4.17.3.65.26.35.2.74.140.063|1113a9a3b6ab56718294b057",
          "04.2513.0.57.36.250.7.16.4.67.3.142|151531b70bb40891a2547369",
          "751.5.36.2.2.65.07.0.473.34.160.142|00ab0515a2267a8869b8934b",
          "05.162.16.0.5.37.2413.35.640.47.7.2|666128128957061b3804759a",
          "06.651.3.052.47.54.1.37.1.2.2430.76|aaa7230a455b471130b39168",
          "0.2.27.342.3.063.15.6501.5.74.46.17|777506b76853452aa939132b",
          "15.37.2.65.36.143.072.2610.0.5.74.4|777506783440391556a126ab",
          "6.0.3513.340.7.14.26.0.57.172.45.26|22232539a859a486b906b137",
          "4.271.6.0.05.5.34.26.17.76.15.34230|b6bbb170643b189a1827945a",
          "64.2.75.35210.4.16.043.1.37.26.57.0|3339135763b05968604a228a",
          "3.740.4.36.57.052.16.27.65.1.0431.2|a1a12a513608365487475b9a",
          "1.2.36.3.07.25.47.0.64.152.540.7613|bbb902823baa684467a95519",
          "2.64.16.051.15.2.47.34.0.3603.572.7|99938791617a22a6b05a3434",
          "0.47.6.540.24.251.16.76.37.3523.1.0|95953493184967185a03b267",
          "2.473.2.650.76.04.362.15.0.341.5.17|116914bb634026799355387a",
          "760.5412.45.04.25.173.1.0.26.3.67.3|111564812240330a85a0759b",
          "34.2.17.6.46.07.0623.5.1.341.750.25|666b1906490342895aaa257b",
          "2.453.1.06.3.35.16.2.07120.57.74.64|8886283807b36a1ab1995514",
          "06.67.1.0.1421.7.453.5.24.35.270.36|4448a68241a1503a69b60b79",
          "160.24.3.15.471.5632.3.75.0.24.07.6|5050b526195419a084347a37",
          "54.64.073.27.360.352.061.1.7.2.1.45|224526446167a0b5b3013859",
          "34.173.27.56.3602.0.75.4.1.64.2.051|444b524a393b66112018b079",
          "37.16.15.25.54210.7.0.4.64.36.073.2|4443b24123a460a9a8051978",
          "152.15.0.34.7.043.3601.2.47.5.67.26|66652016019bab073583548a",
          "15.3.04.26.1623.34.0.7.271.4.65.570|44348a35140b88b270a6b259",
          "1.5.35.1.65.2.460.76.24.043.072.371|669a6988b29747ab5a03b124",
          "14.573.2.65.3601.472.74.2.0.35.06.1|444a83a04b91395115606257",
          "65.07.24.3701.543.162.2.35.4.06.7.1|3313951a5093b25674440728",
          "26.4.75.5602.241.07.153.6.37.34.0.1|3335a04307464b6228961958",
          "2.06.24.76.0.4.35.6403.5.172.351.17|77714a67a689ba39b2091325",
          "6.57.07.75.163.2.2.340.36.4.04.1521|bbb4b56313212487408a779a",
          "47.062.3.563.24.05.24.751.6.1.3.170|15bbb700375138794614623a"
        ],
        "9": [
          "5.1.460.07.341.07.7402.360.1.6.253.250|6464263535aba67ab027914827b",
          "670.1720.34.25130.4.0.04.26.360.15.7.5|333913826359b2467011087a018",
          "35.16.3.07.6.2.240.560.740.0510.4723.1|9991b397714a00a836a5682a678",
          "3.46.270.150.361.7.2.0.05.14.640.57320|bbb40225b682733814a19a493ab",
          "5.650.14.16.04.3.370.7.4610.250.2.0732|883824b813246bb9567ab190169",
          "361.14.0520.2603.04.170.3.65.4.2.7.570|22239420073150b75b3a365b148",
          "1.250.043.54.6720.46.2510.370.06.1.3.7|4446161328125377b6092a58467",
          "0520.751.5.46.04.34.36030.27.670.2.1.1|6666543083450711208790681ab",
          "6.14.270.073.5.2.7510.46.05.3620.3.140|666b1836487b1393a922950729b",
          "541.2.152.6.0.370.740.4603.05.16.3.270|70066920739784285b5b127a56b",
          "3.27.2.560.07.140.653.0.1420.3.7501.46|8585b812457a14aaa3663b38069",
          "46.650.1.2710.7.143.0620.3.240.3.57.05|333526b38660105a81b4a168579",
          "6730.3.561.140.7.240.1.36.05.05.2.4702|0b0b4071b8922789353526ab035",
          "16.540.16.4.7530.6501.370.0.27.2.042.3|45451a57a1364b8689a02502146",
          "24030.0.7.15.3.24.460.0712.170.36.65.5|050650719046a977783820683ab",
          "0.3.76210.1.1703.360.57.640.2.45.05.24|222b8243a0275597b646414579a",
          "162.240.07.04130.3.150.45.57.260.6.3.7|333053234a675627b1180809158",
          "3501.16.64.7.0720.2.16.3.5403.0.250.47|000491602168aab8244583b4a78",
          "740.05.673.4.5.2701.16.3.250.1620.04.3|525205a1965989608143a08927b",
          "0.253.270.761.5720.16.350.0.340.1.4.64|42423410241668135b8539ab678",
          "560.0.35.153.0.1.7.471.27.260.6420.340|aaa9814a7bb768357233020909b",
          "6.340.2702.5.06.2701.1.35.74.163.0.450|25258254992179b18b0437561ab",
          "3410.0620.05.4.25.6.56.1730.24.370.1.7|0007a1209779b11486243856179",
          "270.45013.05.34.76.5720.1.3.640.2.0.16|1112a152b63170540859834b058",
          "360.1.7521.05.56.2.140.043.470.2.3.670|22259612343766708b048b7a08b",
          "14.1.670.7630.240.3.0521.57.26.4.0.350|333b563a67b684208247091624b",
          "57032.07.140.1.25.260.4.6.051.36.3.740|000180b14842509a382b567925b",
          "14.07.450.16.0.7.2530.64.3.5.3610.2702|6bbbb14152629a68a3a0730726a",
          "1.06.250.0.2.6.74.342.1703.5601.350.47|888137a86bb72692a9159092a47",
          "5.26.07.2.14030.042.3.751.16.6.350.470|44452b57a467871a0b2351894ab",
          "76.0.3.260.642.470.170.35.5.05.14310.2|aaaa67921a7895056344304b356",
          "370.2.1.65.263.06.0710.452.740.140.3.5|606089628975068943457173b4a",
          "153.7.340.170.061.540.652.07.3.4.2.260|06065208259472b4b334176a35b",
          "2402.0.56.153.360.2.4.7.67.370.14.0510|000b1053b32a4b9834926a7849b",
          "2.462.3.240.350.0.160.07.57.7.153.6410|b3b31616ba01735448a2a46b789",
          "260.04.540.2.1.053.351.7.1.67.470.3602|b0b09b513b6256a52a17902a468",
          "47230.36.35.5.04.0.1.6.260.270.14.7510|0009890b12b817ba6405234a89b",
          "4.0.2.3503.57.05.16.6410.1.762.370.240|33351a4359a4697b6778b0297ab",
          "460.15.6720.540.3.1.251.37.0.24.7603.0|2226928b7a70a0339a034a61156",
          "5420.340.27031.35.1.6.05.0.1.76.470.26|222672310360a10a9b01a24859b",
          "35.15.263.5410.47.6.36020.0.04.1.270.7|66687225a602334183a9014b36a",
          "1730.541.3.0.270.1.2602.7.64.45.350.06|05111898aa9b3a66b4660024704",
          "250.670.5.4.04.04.1621.370.3503.7.16.2|6a6660b1a880827187945017345",
          "740.2530.0.2.4520.17.17.6.56.36.0410.3|141484139ba12789a56a005604a",
          "3.1.673.05.370.7602.45.041.2.160.240.5|55573a5867a9291736b2440249a",
          "2710.5.360.1620.043.7.24.4.05.65.170.3|00a03a54806467233294b18923a",
          "1502.7.360.3.640.560.0.1.25.47.243.071|000b6858a0242549ab193a7b245",
          "0410.562.37.36.0.2503.650.47.1.240.7.1|000048b9795111656533256927a"
        ],
        "10": [
          "271.04.760.0.35.2.54102.1703.6.361.4501.1|6667b1630a1562709298a447a2709a",
          "26131.0.34.2510.04.57120.3.15.1.7.670.460|00078026bba41b2435375553a0935a",
          "37031.24.45.361.06210.140.7.2.5.170.6.051|0000344b34a954127b51962803b459",
          "1.07.2.351.740.4.2.16301.65.34.56101.0720|7a7a8a307938b14b714ba264b5937a",
          "640.16.25.14.0.3.5.27101.4701.0.36012.753|7771374988b003aa1a80a2ab265b78",
          "071.2.5.1532.7401.1.650.47.340.2.3610.061|333a8139662baba50647480478a04b",
          "7.6.2610.150.5.0432.071.350.4710.241.3.16|222b31b5629859755a860378469378",
          "4.15.3.250.04.14021.3603.671.5.2710.7.061|5554b5931504318676b979a626397b",
          "37.24130.1.7.051.6.3.2610.170.06.542.4501|11182016803491baa7ab47597b4b78",
          "24.06.351.64013.071.1.1.4502.7.3.270.5601|33341356239700b72b1aa774b8a24b",
          "760.4501.1621.2.3501.571.340.2.1.073.6.04|1414591459026920a212374586bb06",
          "0.1601.2.471.3402.1.05.5.7401.361.253.670|11160159b9383b44848baaa2467389",
          "4730.170.361.5.3501.1.7.6421.061.250.2.04|000428b077b28197a1625494319478",
          "0.2.261.07.560.6431.170.3.75101.142.350.4|8886936380559ba4a242571925846a",
          "2.5.0612.07.153.7410.1.34.360.4.25101.670|aa4a641283ab287545b325a027958b",
          "46.07.740.36.5.250.17310.04101.6.2.3.1521|6666b176213072a0385b54b977257b",
          "35.7.16.34101.1.4721.0.05.2.6410.2630.570|33324376959aa20ba558b9107359ab",
          "0.163.6.45.2710.1.360.2710.34.0510.5.7412|4747b471904bbb3889953a61612679",
          "251.0.3.370.451.1403.6401.56.2.7.17.06201|bbbb1085ab6477560433563259a046",
          "2.371.1.04.56120.150.750.4713.6.2.360.041|44452409b347b36561717a7a81b56a",
          "2.0.6.35.05.47310.740.170.140.3.56121.261|5553975867684a1534678bab2aa0ab",
          "26.7.35.5710.473.160.2.1.6410.0510.3.0412|333579b34412924a88bb050896b589",
          "1.4.5412.3.06130.25.270.361.0510.740.1.67|4440a743847b696b52852228917689",
          "270.36102.7510.0613.6.4.14.371.540.1.05.2|1116931a3401b720728a3328756028",
          "2.3701.351.14.04.6.160.7601.053.47210.2.5|9191790a693765481347692288b127",
          "1701.1.0420.3.5601.2531.750.341.47.06.2.6|0002901449b8682775562a54326457",
          "07.45101.1601.3.1730.05.7.6.3.5602.241.24|1112405194506294792438aba9b12a",
          "5401.3.27.0.17021.253.14.36.0.7510.6.4601|444382459925069b70b6157a0b904b",
          "3.7.6720.15.25010.14.54.271.36101.063.0.4|4449a3456356b89280972271882478",
          "241.4.64.76101.251.350.0.1620.3.170.073.5|337397a29a074553540b128a034679",
          "6410.06.270.07.4.3.2.15230.341.75101.56.1|7979a97b126329308751a080489027",
          "3.04310.05.6.1.2610.270.351.14.471.7.5602|11170121874b29855b3696a5bb5679",
          "67.0431.5.051.350.741.1.2.460.2.160.37201|bbb79b13a6b411342585008a13548a",
          "061.170.4.15.65.3602.2.27101.0431.540.3.7|771731b807545093488a9521956078",
          "450.2.2.761.15012.1.0610.3.3403.67.57.041|444456b124808b0a396363b806789a",
          "4.170.2.34201.05.5601.740.063.251.671.1.3|33382347584759138619650167b59a",
          "1701.1.07.240.26013.45.0.3.341.650.5621.7|4442604102b847aa935a398053908a",
          "0510.14.36.5610.270.0.640.7.3.451.27132.1|a4a47aaa1b28045369093261039036",
          "16.4.2.05103.651.07.5412.7.3.36.170.24010|33335a094640938a57bb61b6b426ab",
          "3.5.2601.351.460.672.1.04.24031.1501.07.7|8887a83094739136255524ab294289",
          "4.342.37.0613.150.5.2710.7.651.0410.160.2|33a348a49141902638651b2769869a",
          "4.06.16.271.1.7410.27.0.54031.3501.3.6520|8585081725498abb9b36396125b389",
          "64.170.7.4.0530.3.35121.2.570.2610.041.16|6464841561b892a019b6a97036a489",
          "641.360.0521.0.2.1703.251.5.361.470.7.140|22624675b209b05539a1818506819b",
          "16.0410.350.3.763.1.07201.5.65.4.2410.271|666ba16b1a40491a8220347812a56b",
          "05.2.4.071.5.6501.14.160.2.371.3402.76013|bbb30757b96ab395a5a7042618a359",
          "6.2701.362.3403.1.46010.051.5.751.24.17.0|5556b5a422019281a6873391335168",
          "0521.3.2501.670.7603.2.5.061.140.4.14.371|0202602758a089a434734bb143827b"
        ]
      };
    }
  });

  // project/endless.js
  var require_endless = __commonJS({
    "project/endless.js"(exports, module) {
      "use strict";
      var layouts = require_layouts();
      function random(key) {
        let x = key >>> 0;
        return (n) => {
          x = Math.imul(x, 1664525) + 1013904223 >>> 0;
          return Math.floor(n * x / 4294967296);
        };
      }
      function mix(a, r) {
        for (let i = a.length - 1; i > 0; i--) {
          let j = r(i + 1), v = a[i];
          a[i] = a[j];
          a[j] = v;
        }
        return a;
      }
      function profile(stage) {
        const total = stage <= 6 ? stage * 2 : stage <= 24 ? stage + 6 : 30 + Math.floor(7 * Math.log2(1 + (stage - 24) / 5));
        const count = stage <= 6 ? 1 : Math.ceil(total / 10);
        const plates = Array.from({ length: count }, (_, i) => Math.floor(total / count) + Number(i < total % count));
        const f = Math.max(0, stage - 6), speed = 1 - Math.exp(-f / 11);
        return {
          total,
          plates,
          seal: stage < 8 ? 0 : Math.min(6, 1 + Math.floor((stage - 8) / 3)),
          dark: stage >= 11 && stage % 6 === 5,
          double: stage >= 12 && stage % 6 === 0,
          safe: Math.round(2140 - 1140 * speed),
          warn: Math.round(690 - 270 * speed),
          watch: Math.round(780 + 390 * speed),
          peek: Math.min(86, 50 + Math.floor(36 * speed))
        };
      }
      function deal(stage, seed, index, profileData) {
        const size2 = profileData.plates[index], r = random(seed ^ Math.imul(stage, 2475341747) ^ Math.imul(index + 1, 1232878225));
        const options = layouts[size2], sample = options[r(options.length)];
        const [sets, path] = sample.split("|");
        const ids = mix([0, 1, 2, 3, 4, 5, 6, 7], r), places = mix(Array.from({ length: 12 }, (_, i) => i), r);
        const stacks = places.map(() => []), locks = places.map(() => 0);
        sets.split(".").forEach((s, i) => stacks[places[i]] = s.split("").map((ch) => ids[+ch]).reverse());
        const route = Array.from(path, (s) => places[parseInt(s, 16)]);
        const visited = /* @__PURE__ */ new Set(), safe = [], taken = places.map(() => 0), freq = ids.map(() => 0);
        let m = 0;
        for (const i of route) {
          if (!visited.has(i) && m) safe.push([i, m]);
          visited.add(i);
          const a = stacks[i], k = a[a.length - 1 - taken[i]++];
          if (++freq[k] % 3 === 0) m++;
        }
        const max = Math.min(4, 1 + Math.floor((stage - 8) / 4));
        for (const [i, m2] of mix(safe, r).slice(0, profileData.seal)) locks[i] = Math.min(m2, max);
        return { stacks, locks, route };
      }
      function brief(k) {
        const p = profile(k);
        if (p.double) return "\u7A81\u51FB\u68C0\u67E5 \xB7 \u5C0F\u5FC3\u8FDE\u7EED\u56DE\u5934";
        if (p.dark) return "\u7184\u706F\u81EA\u4E60 \xB7 \u76EF\u4EBA\u65F6\u770B\u4E0D\u89C1\u4E0B\u5C42";
        if (k === 7) return "\u53CC\u76D8\u4E0A\u684C \xB7 \u5148\u632A\u4E24\u4EF6\u518D\u4E09\u6D88";
        if (k >= 8) return p.plates.length + " \u76D8 \xB7 \u5148\u4E09\u6D88\u6495\u5F00\u5C01\u6761";
        return "\u5403\u5149 " + p.total + " \u4EFD";
      }
      module.exports = { profile, deal, brief };
    }
  });

  // project/desk.js
  var require_desk = __commonJS({
    "project/desk.js"(exports, module) {
      "use strict";
      var { deal, profile } = require_endless();
      var CAPTURE_MS = 1340;
      var heights = [
        [1, 1, 1, 1, 1, 1],
        [2, 2, 2, 1, 1, 1, 1, 1, 1],
        [2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1],
        [3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1],
        [4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1],
        [4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2]
      ];
      function roll(seed) {
        let x = seed >>> 0;
        return (n) => {
          x = Math.imul(x, 1664525) + 1013904223 >>> 0;
          return Math.floor(n * x / 4294967296);
        };
      }
      function mix(a, r) {
        for (let i = a.length - 1; i > 0; i--) {
          const j = r(i + 1), v = a[j];
          a[j] = a[i];
          a[i] = v;
        }
        return a;
      }
      function board(stage, r) {
        if (stage === 1) {
          const a = r(2) + 1, b = 3 - a;
          return [[a], [b], [a], [b], [a], [b]];
        }
        const rem = mix(heights[stage - 1].slice(), r), cols = rem.map(() => []);
        const first = mix([0, 1, 2, 3, 4, 5, 6, 7], r), kinds = first.concat(mix(first.slice(0, 6), r));
        const put = (i, k) => {
          cols[i].push(k);
          rem[i]--;
        };
        function ring(start, n) {
          const order = mix(rem.map((_, i) => i), r).sort((a, b) => rem[b] - rem[a]);
          for (let i = 0; i < n; i++) {
            put(order[i], kinds[start + i]);
            put(order[i], kinds[start + (i + 1) % n]);
            put(order[n + i], kinds[start + i]);
          }
          for (let i = n; i < 6; i++) {
            put(order[i], kinds[start + i]);
            put(order[2 * i], kinds[start + i]);
            put(order[2 * i + 1], kinds[start + i]);
          }
        }
        if (stage >= 3) ring(0, stage);
        if (stage === 6) ring(6, 3 + r(4));
        for (let g = stage === 6 ? 12 : stage >= 3 ? 6 : 0; g < stage * 2; g++) {
          const k = kinds[g], left = stage * 2 - g, selected = [];
          for (let i = 0; i < cols.length; i++) if (rem[i] === left) selected.push(i);
          const fresh = g === 0 ? 3 : g < 3 ? 2 : 1;
          while (selected.length < 3) {
            let top = -1, high = -Infinity, needFresh = selected.filter((i) => !cols[i].length).length < fresh;
            for (let i = 0; i < cols.length; i++) {
              if (!rem[i] || selected.includes(i)) continue;
              const pile = cols[i], value = r(120) + (needFresh === !pile.length ? 400 : 0) + rem[i] * 35 - (pile[pile.length - 1] === k ? 550 : 0);
              if (value > high) {
                high = value;
                top = i;
              }
            }
            selected.push(top);
          }
          for (const i of selected) put(i, k);
        }
        return cols.map((a) => a.reverse());
      }
      var Desk = class {
        constructor(opts = {}) {
          const seed = Number(opts.seed);
          this.seed = Number.isInteger(seed) && seed > 0 && seed <= 2147483646 ? seed : 1 + Math.floor(Math.random() * 2147483646);
          this.stage = Number.isSafeInteger(+opts.stage) && +opts.stage > 0 ? +opts.stage : 1;
          this.cards = Array.from(new Set(Array.isArray(opts.cards) ? opts.cards : []));
          this.emit = typeof opts.emit === "function" ? opts.emit : () => {
          };
          const has = (k) => this.cards.includes(k), base = this.seed ^ Math.imul(this.stage, 1705976125);
          this.rules = profile(this.stage);
          this.page = 0;
          this.offset = 0;
          this.echo = false;
          this._echoNext = false;
          if (this.stage <= 6) {
            this.stacks = board(this.stage, roll(base ^ 419118113));
            this.locks = this.stacks.map(() => 0);
          } else this._deal();
          this.limit = has("pocket") ? 6 : 5;
          this.undos = has("rewind") ? 3 : 1;
          this.magnetLeft = has("magnet") ? 2 : 0;
          this.shieldLeft = has("shield") ? 1 : 0;
          this.buddyEvery = has("magnet") ? 2 : 3;
          this.breakTime = 0;
          this.biteMs = has("speed") ? 210 : 360;
          this.time = 0;
          this.frozen = 0;
          this.mouth = 0;
          this.held = false;
          this.end = null;
          this.total = this.rules.total;
          this.matched = 0;
          this.meals = 0;
          this.bites = 0;
          this.strikes = 0;
          this.tray = [];
          this.queue = [];
          this._pending = [];
          this._carry = 0;
          this._undoSpent = 0;
          this._speedUsed = false;
          this._pocketUsed = false;
          this._round = 0;
          this._random = roll(base ^ 306163134);
          this._schedule();
        }
        _deal() {
          const pack = deal(this.stage, this.seed, this.page, this.rules);
          this.stacks = pack.stacks;
          this.locks = pack.locks;
        }
        locked(i) {
          return Math.max(0, (this.locks[i] || 0) - this.matched + this.offset);
        }
        get ready() {
          return this.queue.length > 0;
        }
        get eating() {
          return this.held && this.ready && !this.frozen && !this.end && this.moment.name !== "watch";
        }
        get canUndo() {
          return !!(this.undos && this._pending.length && !this.frozen && !this.end);
        }
        _power(id) {
          this.emit("power", { id });
        }
        _schedule() {
          const n = this._round++, r = this._random, s = this.stage;
          if (s > 6) {
            const q = this.rules;
            this.echo = this._echoNext;
            this._echoNext = false;
            const safe2 = (this.echo ? 830 : !n ? q.safe + 1040 : q.safe + r(5) * 160) + this.breakTime;
            this.breakTime = 0;
            this._warning = q.warn + (n === 0 ? 80 : 0);
            this._watch = q.watch + r(4) * 125;
            if (!this.echo && q.double && n % 3 === 0) this._echoNext = true;
            const bluff = !this.echo && safe2 > 1300 && (n === 1 || n > 1 && r(100) < q.peek);
            this.moment = { name: "teach", from: this.time, end: this.time + safe2, bluff: bluff ? this.time + Math.min(safe2 - 650, 610 + r(6) * 110) : -1 };
            return;
          }
          const safe = (n === 0 ? s === 1 ? 6600 : 5100 - 180 * s : 3100 - 160 * s + 200 * r(7)) + this.breakTime;
          this.breakTime = 0;
          const warning = 1080 - 65 * s + (n === 0 ? 100 : 0), watch = 780 + r(4) * 145;
          const fake = s >= 2 && (n === 1 || n > 1 && r(4) < (s >= 5 ? 2 : 1));
          this._watch = watch;
          this._warning = warning;
          this.moment = { name: "teach", from: this.time, end: this.time + safe, bluff: fake ? this.time + Math.min(safe - 710, 960 + 180 * r(5)) : -1 };
        }
        _next() {
          const name = this.moment.name;
          if (name === "turn") {
            this._schedule();
            return;
          }
          const next = name === "teach" ? "warning" : name === "warning" ? "watch" : "turn";
          const d = next === "warning" ? this._warning : next === "watch" ? this._watch : 440;
          this.moment = { name: next, from: this.time, end: this.time + d, bluff: -1 };
          if (next === "warning") this.emit("alert", {});
          if (next === "watch" && this.held) this._catch();
        }
        _finish(reason) {
          this.end = reason;
          this.held = false;
          this.emit("end", { reason });
        }
        _magnet(k) {
          let at = -1, index = -1, depth = Infinity;
          for (let i = 0; i < this.stacks.length; i++) {
            const a = this.stacks[i], j = a.lastIndexOf(k);
            if (j >= 0 && a.length - 1 - j < depth) {
              at = i;
              index = j;
              depth = a.length - 1 - j;
            }
          }
          if (at < 0) return false;
          this.stacks[at].splice(index, 1);
          this.magnetLeft--;
          this.emit("pull", { i: at, k });
          this._power("magnet");
          return true;
        }
        pick(i) {
          if (this.end || this.frozen || !Number.isInteger(i) || !this.stacks[i] || !this.stacks[i].length) return false;
          if (this.locked(i)) {
            this.emit("blocked", { reason: "sealed", left: this.locked(i) });
            return false;
          }
          if (this.queue.length >= 2) {
            this.emit("blocked", { reason: "queue" });
            return false;
          }
          const k = this.stacks[i].pop(), last = this.tray.lastIndexOf(k), slot = last < 0 ? this.tray.length : last + 1;
          this.tray.splice(slot, 0, k);
          this._pending.push({ i, k });
          this.emit("pick", { i, k, slot });
          const n = this.tray.filter((v) => v === k).length;
          if (n === 3 || n === 2 && this.magnetLeft > 0 && this._magnet(k)) {
            this.tray = this.tray.filter((v) => v !== k);
            this._pending = this._pending.filter((o) => o.k !== k);
            const unlock2 = this.locks.some((v, i2) => v && this.locked(i2) === 1 && this.stacks[i2].length);
            this.matched++;
            const buddy = this.matched % this.buddyEvery === 0 && this.cards.includes("buddy");
            if (!buddy) this.queue.push(k);
            this.emit("match", { k });
            if (this.cards.includes("rewind") && this.cards.includes("pocket") && this.undos < 3) {
              this.undos++;
              this.emit("pair", { id: "pocket" });
            }
            if (buddy) {
              this.meals++;
              this.bites += 3;
              this._power("buddy");
              if (this.meals === this.total) this._finish("clear");
            }
            if (!this.end && this.page + 1 < this.rules.plates.length && this.matched - this.offset === this.rules.plates[this.page]) {
              this.page++;
              this.offset = this.matched;
              this._deal();
              this.emit("page", { n: this.page + 1 });
            } else if (unlock2) this.emit("unseal", {});
          } else if (this.tray.length >= this.limit) {
            if (this.undos > 0) this._undo(true);
            else this._finish("full");
          } else if (this.tray.length === 5 && !this._pocketUsed) {
            this._pocketUsed = true;
            this._power("pocket");
          }
          return true;
        }
        _undo(auto) {
          if (!this.canUndo) return false;
          const { i, k } = this._pending.pop();
          this.tray.splice(this.tray.lastIndexOf(k), 1);
          this.stacks[i].push(k);
          this.undos--;
          if (this._undoSpent++ > 0) this._power("rewind");
          this.emit("undo", { auto, i, k });
          return true;
        }
        undo() {
          return this._undo(false);
        }
        down() {
          if (this.end || this.frozen || this.held) return false;
          if (!this.ready) {
            this.emit("blocked", { reason: "empty" });
            return false;
          }
          this.held = true;
          if (this.moment.name === "watch") {
            this._catch();
            return false;
          }
          return true;
        }
        up() {
          if (this.held && this.moment.name === "warning") this.emit("dodge", {});
          this.held = false;
        }
        _catch() {
          this.held = false;
          if (this.shieldLeft) {
            this.shieldLeft--;
            this._power("shield");
            if (this.cards.includes("speed")) {
              this.breakTime = 2e3;
              this.emit("pair", { id: "shield" });
            }
            return;
          }
          this.strikes++;
          this.frozen = CAPTURE_MS;
          this.emit("catch", { n: this.strikes });
        }
        _bite() {
          const k = this.queue[0];
          this.bites++;
          if (this.biteMs === 210 && !this._speedUsed) {
            this._speedUsed = true;
            this._power("speed");
          }
          this.emit("bite", { k });
          if (this.mouth === 3 * this.biteMs) {
            this.queue.shift();
            this.meals++;
            this.mouth = 0;
            if (!this.ready) this.held = false;
            this.emit("combo", { k });
            if (this.meals === this.total) this._finish("clear");
          }
        }
        advance(ms) {
          if (this.end || !Number.isFinite(ms) || ms <= 0) return;
          const raw = ms + this._carry;
          let left = Math.floor(raw + 1e-7);
          this._carry = raw - left;
          while (left > 0 && !this.end) {
            if (this.frozen) {
              const d2 = Math.min(this.frozen, left);
              left -= d2;
              this.frozen -= d2;
              if (!this.frozen) {
                if (this.strikes >= 2) this._finish("caught");
                else this.emit("reprieve", {});
              }
              continue;
            }
            const eat = this.eating;
            const d = Math.min(left, this.moment.end - this.time, eat ? this.biteMs - this.mouth % this.biteMs : Infinity);
            this.time += d;
            left -= d;
            if (eat) {
              this.mouth += d;
              if (this.mouth % this.biteMs === 0) this._bite();
            }
            if (!this.end && this.time === this.moment.end) this._next();
          }
        }
      };
      module.exports = { Desk };
    }
  });

  // project/school.js
  var require_school = __commonJS({
    "project/school.js"(exports, module) {
      "use strict";
      var VERSION = 3;
      var CARDS = {
        magnet: { name: "\u9694\u7A7A\u5939\u83DC", desc: "\u524D\u4E24\u6B21\u51D1\u6210\u4E00\u5BF9\uFF0C\u81EA\u52A8\u5438\u6765\u7B2C\u4E09\u4EF6", tag: "\u5438", color: "#ff889f", say: "\u7B77\u5B50\u81EA\u5DF1\u52A8\u4E86\uFF01" },
        speed: { name: "\u4ED3\u9F20\u816E\u5E2E", desc: "\u6BCF\u53E3\u53EA\u7528 0.21 \u79D2\uFF0C\u56DE\u5934\u524D\u591A\u70AB\u4E00\u53E3", tag: "\u5FEB", color: "#ffe050", say: "\u4E00\u53E3\u4E00\u4E2A\uFF01" },
        pocket: { name: "\u6821\u670D\u6697\u888B", desc: "\u591A\u4E00\u4E2A\u7A7A\u4F4D\uFF0C\u80FD\u591A\u85CF\u4E00\u79CD\u96F6\u98DF", tag: "\u888B", color: "#69e2cd", say: "\u8FD8\u85CF\u5F97\u4E0B\uFF01" },
        shield: { name: "\u540C\u684C\u80CC\u9505", desc: "\u6BCF\u8282\u8BFE\u7B2C\u4E00\u6B21\u88AB\u6293\uFF0C\u540C\u684C\u66FF\u4F60\u625B", tag: "\u6321", color: "#b29aff", say: "\u662F\u6211\u56BC\u7684\uFF01" },
        rewind: { name: "\u53CD\u6094\u6A61\u76AE", desc: "\u6BCF\u8282\u8BFE\u591A\u64A4\u56DE\u4E24\u6B21\uFF0C\u683C\u6EE1\u81EA\u52A8\u6551\u573A", tag: "\u64A4", color: "#ffaf62", say: "\u521A\u624D\u4E0D\u7B97\uFF01" },
        buddy: { name: "\u5E72\u996D\u642D\u5B50", desc: "\u6BCF\u51D1\u9F50\u7B2C\u4E09\u4EFD\uFF0C\u540C\u684C\u76F4\u63A5\u5E2E\u4F60\u5403\u6389", tag: "\u5403", color: "#88c6ff", say: "\u8FD9\u4EFD\u6211\u5305\u4E86\uFF01" }
      };
      var pairs = [
        { ids: ["magnet", "buddy"], text: "\u540C\u684C\u6539\u6210\u6BCF\u4E24\u4EFD\u5E2E\u5403\u4E00\u4EFD", say: "\u4E24\u4EFD\u5C31\u5E2E\u5403\uFF01" },
        { ids: ["pocket", "rewind"], text: "\u6BCF\u6B21\u4E09\u6D88\u8865\u4E00\u6B21\u64A4\u56DE\uFF0C\u6700\u591A\u4E09\u6B21", say: "\u64A4\u56DE\u53C8\u957F\u51FA\u6765\u4E86\uFF01" },
        { ids: ["speed", "shield"], text: "\u6321\u6293\u540E\uFF0C\u4E0B\u6B21\u80CC\u8EAB\u591A\u4E24\u79D2", say: "\u540C\u684C\u62D6\u4F4F\u5B83\u4E86\uFF01" }
      ];
      var pairFor = (k, others) => pairs.find((p) => p.ids.includes(k) && p.ids.every((v) => v === k || others.includes(v)));
      var ids = Object.keys(CARDS);
      var STICKERS = ["\u85AF\u6761\u6821\u957F", "\u6C49\u5821\u523A\u5BA2", "\u751C\u5708\u5929\u4F7F", "\u9E21\u817F\u5927\u4FA0", "\u6C7D\u6C34\u706B\u7BAD", "\u62AB\u8428\u4E4B\u738B"];
      var LESSONS = ["\u5F00\u5B66\u7B2C\u4E00\u53E3", "\u62BD\u5C49\u6709\u5939\u5C42", "\u540C\u684C\u653E\u4E2A\u54E8", "\u5634\u66FF\u8BF7\u5C31\u4F4D", "\u73ED\u4E3B\u4EFB\u5DE1\u573A", "\u671F\u672B\u5927\u626B\u8361"];
      var MORE_LESSONS = ["\u52A0\u9910\u65F6\u95F4", "\u5939\u5FC3\u62BD\u5C49", "\u540E\u6392\u4F20\u83DC", "\u53CC\u5C42\u4FBF\u5F53", "\u7184\u706F\u81EA\u4E60", "\u7A81\u51FB\u68C0\u67E5"];
      function lessonName(stage) {
        const n = Number.isSafeInteger(stage) && stage > 0 ? stage : 1;
        return n <= 6 ? LESSONS[n - 1] : MORE_LESSONS[(n - 1) % 6];
      }
      var seed = () => 1 + Math.floor(Math.random() * 2147483646);
      var valid = (v, min, max, d) => Number.isInteger(v) && v >= min && v <= max ? v : d;
      function options(cards, key) {
        const rest = ids.filter((i) => cards.indexOf(i) < 0);
        let x = key;
        for (let i = rest.length - 1; i > 0; i--) {
          x = Math.imul(x, 1664525) + 1013904223 >>> 0;
          let j = Math.floor(x / 4294967296 * (i + 1));
          const a = rest[i];
          rest[i] = rest[j];
          rest[j] = a;
        }
        return rest.slice(0, 3);
      }
      function progress(old) {
        const raw = Array.isArray(old.badges) ? old.badges : [];
        if (old.version === VERSION) {
          const level2 = valid(old.level, 1, raw.length + 1, 1);
          const badges2 = Array.from({ length: Math.max(6, raw.length, level2) }, (_, i) => valid(raw[i], 0, 2, 0));
          return { level: level2, badges: badges2, pending: !!old.pending && !!badges2[level2 - 1] };
        }
        const lesson = valid(old.level, 1, 6, 1);
        const badges = STICKERS.map((_, i) => valid(raw[i], 0, 2, 0));
        const pending = !!old.pending && !!badges[lesson - 1];
        const complete = valid(old.complete, 0, 999999, 0);
        const past = Math.max(0, complete - Number(lesson === 6 && pending));
        const level = past * 6 + lesson;
        while (badges.length < level) badges.push(badges.length < level - 1 || pending ? 1 : 0);
        return { level, badges, pending };
      }
      var School = class {
        constructor(api) {
          this.api = api;
          const old = api.get("school2") || {};
          const { level, badges, pending } = progress(old);
          this.level = level;
          this.badges = badges;
          this.pending = pending;
          this.seed = valid(old.seed, 1, 2147483646, seed());
          this.cards = Array.isArray(old.cards) ? Array.from(new Set(old.cards.filter((i) => ids.includes(i)))).slice(0, 3) : [];
          this.pin = valid(old.pin, -1, badges.length - 1, -1);
          if (!this.badges[this.pin]) this.pin = -1;
          this.save();
        }
        get count() {
          return this.badges.reduce((n, b) => n + Number(b > 0), 0);
        }
        get gold() {
          return this.badges.reduce((n, b) => n + Number(b === 2), 0);
        }
        get complete() {
          return Math.floor((this.level - 1 + Number(this.pending)) / 6);
        }
        get choices() {
          return options(this.cards, this.seed);
        }
        save() {
          const { level, seed: seed2, cards, badges, pin, pending, complete } = this;
          this.api.set("school2", { version: VERSION, level, seed: seed2, cards: cards.slice(), badges: badges.slice(), pin, pending, complete });
        }
        win(r, practice) {
          const ix = r.stage - 1, before = this.badges[ix] || 0;
          const stars = r.strikes === 0 && !r.undoUsed ? 2 : 1;
          const current = r.stage === this.level && r.seed === this.seed;
          if (practice ? !before : !current) return { before, stars, better: false };
          this.badges[ix] = Math.max(before, stars);
          if (this.pin < 0 && !before && this.count === 1) this.pin = ix;
          if (!practice) this.pending = true;
          this.save();
          return { before, stars, better: this.badges[ix] > before };
        }
        next(id, replace) {
          if (!this.pending) return false;
          if (id === "skip") {
            if (this.cards.length !== 3) return false;
          } else {
            if (!this.choices.includes(id)) return false;
            if (this.cards.length === 3) {
              const i = this.cards.indexOf(replace);
              if (i < 0) return false;
              this.cards[i] = id;
            } else this.cards.push(id);
          }
          this.level++;
          if (this.badges.length < this.level) this.badges.push(0);
          this.seed = seed();
          this.pending = false;
          this.save();
          return true;
        }
        change() {
          if (!this.pending) {
            this.seed = seed();
            this.save();
          }
        }
      };
      module.exports = { School, LESSONS, STICKERS, CARDS, seed, pairFor, lessonName };
    }
  });

  // project/classroom.js
  var require_classroom = __commonJS({
    "project/classroom.js"(exports, module) {
      "use strict";
      var { CARDS, STICKERS, pairFor, lessonName } = require_school();
      var { brief } = require_endless();
      var artNames = STICKERS.slice(0, 6).concat(["\u5377\u738B\u773C\u955C", "\u8EB2\u8BFE\u5FCD\u8005", "\u5916\u5356\u9A91\u58EB", "\u6EE1\u5206\u535A\u58EB", "\u71AC\u591C\u51A0\u519B", "\u6559\u5BFC\u4E3B\u4EFB"]);
      var accents = ["#38d2ba", "#ffe068", "#bb99fa", "#ffa874", "#8dc9ff", "#ff94bc"];
      var stickerTitle = (i) => artNames[i % 12] + (i < 12 ? "" : " \xB7 " + (i + 1));
      var { names } = require_round();
      var ink = "#21192b";
      var cream = "#fff8e0";
      var yellow = "#ffdb33";
      var red = "#ff4938";
      var green = "#096342";
      var white = "#ffffff";
      var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      function position(i, n, h) {
        const cols = n > 9 ? 4 : 3, rows = Math.ceil(n / cols), w = 338 / cols, hh = (h * 0.356 - 33) / rows;
        return { x: 26 + w * (i % cols + 0.5), y: h * 0.309 + 17 + hh * (Math.floor(i / cols) + 0.5), w, hh, size: Math.min(w * 0.93, hh * 1.03) };
      }
      function slot(i, n) {
        return 195 + (i - (n - 1) * 0.5) * (n === 6 ? 56 : 64);
      }
      function make2(kit) {
        const { c, rect, line, oval, label, food, cat, pill, badge, iconButton, table, tray, talk, target, imgs, loaded, school } = kit;
        function sticker(i, x, y, w, angle, shiny) {
          c.save();
          c.translate(x, y);
          c.rotate(angle || 0);
          if (shiny) oval(0, 0, w * 0.495, w * 0.495, "#ffce34", ink, 2);
          const index = i % 12;
          if (i >= 12) {
            oval(0, 0, w * 0.465, w * 0.465, accents[Math.floor(i / 6) % 6], ink, 2.5);
            oval(0, 0, w * 0.438, w * 0.438, "#fff9e3", shiny ? "#ffba00" : white, 2);
          }
          if (loaded["s" + index]) c.drawImage(imgs["s" + index], -w * 0.5, -w * 0.5, w, w);
          else food([2, 1, 3, 6, 4, 0][i % 6], 0, 0, w * 0.74, 0, true);
          if (i >= 12) {
            rect(-w * 0.245, w * 0.274, w * 0.49, w * 0.19, w * 0.055, shiny ? yellow : accents[Math.floor(i / 6) % 6], ink, 2);
            label("No." + (i + 1), 0, w * 0.37, w * 0.132, ink, w * 0.432);
          }
          if (shiny) {
            badge(w * 0.35, -w * 0.33, w * 0.117, -0.2);
            badge(-w * 0.35, w * 0.32, w * 0.077, 0.1);
          }
          c.restore();
        }
        function cardIcon(id, x, y, size2) {
          const a = CARDS[id], s = size2 / 50;
          c.save();
          c.translate(x, y);
          c.scale(s, s);
          c.rotate(-0.09);
          rect(-22, -22, 44, 48, 9, ink);
          rect(-22, -24, 44, 47, 9, a.color, ink, 2.5);
          rect(-18, -20, 36, 39, 6, null, "#ffffff9a", 2);
          if (size2 < 35) label(a.tag, 0, 1, 25, ink, 32, cream, 2);
          else if (id === "magnet") {
            food(2, -5, 6, 28, -0.32, true);
            for (const off of [-1, 1]) {
              const pts = [-7 + off * 4, 7, 15 + off * 6, -18];
              line(pts, ink, 4.6);
              line(pts, off < 0 ? "#ffe33d" : "#f57634", 2);
            }
            badge(-13, -13, 5, 0.12);
          } else if (id === "speed") {
            oval(-9, -8, 6, 6, "#d48537", ink, 1.6);
            oval(9, -8, 6, 6, "#d48537", ink, 1.6);
            oval(0, 1, 14, 13, "#dc913f", ink, 1.6);
            for (const side of [-1, 1]) {
              oval(side * 9, 6, 9, 8, cream, ink, 1.2);
              oval(side * 6, -3, 2.2, 2.7, ink);
              oval(side * 11, 5, 3, 2, "#ffa577");
            }
            oval(0, 2, 2.8, 2, ink);
            rect(-2, 5, 4, 5, 1, white, ink, 1);
          } else if (id === "pocket") {
            food(1, 0, -6, 33, -0.19, true);
            line([-15, -3, 15, -3, 13, 11, 0, 17, -13, 11], ink, 2, true, "#2d8ae2");
            line([-14, 0, 14, 0], cream, 1.6);
            badge(0, 7, 6, 0.1);
          } else if (id === "shield") {
            line([0, -18, -16, -11, -14, 5, -10, 11, 0, 18, 10, 11, 14, 5, 16, -11], ink, 2, true, cream);
            line([0, -14, -12, -9, -9, 6, 0, 14, 9, 6, 12, -9], ink, 1.4, true, "#7057d9");
            badge(0, -2, 9, 0.15);
          } else if (id === "rewind") {
            c.rotate(-0.54);
            rect(-17, -10, 32, 21, 5, "#ff7098", ink, 2);
            rect(-17, -10, 13, 21, 4, cream, ink, 2);
            rect(-6, -10, 9, 21, 1, "#6ecade", ink, 1.2);
            c.rotate(0.54);
            line([-15, 13, -9, 13], ink, 1.8);
            line([-6, 15, -3, 14], ink, 1.6);
          } else {
            food(1, -6, -4, 31, -0.16, true);
            food(6, 7, 4, 29, 0.18, true);
            badge(11, -13, 5, 0.22);
          }
          c.restore();
        }
        function panel2(x, y, w, h, bg) {
          rect(x, y + 6, w, h, 24, ink, ink, 3);
          rect(x, y, w, h, 24, bg || cream, ink, 3);
        }
        function board(s) {
          const { h, clock, r, f, beat, burst, toss, msg, shout, matchedAt, signals } = s;
          const danger = ["watch", "warning"].includes(r.moment.name), watch = r.moment.name === "watch";
          const up = r.queue.length > 0, full = r.queue.length >= 2, first = r.stage === 1, room = r.limit - r.tray.length;
          const last = r.meals === r.total - 1;
          const dark = r.rules.dark && watch;
          if (r.rules.dark) rect(-s.marginX, -s.marginY, 390 + s.marginX * 2, h * 0.32 + s.marginY, 0, "#1e125b75");
          cat(f[0], f[1], 193, h * 0.073, h * 0.342);
          if (danger) {
            rect(-s.marginX, -s.marginY, 390 + s.marginX * 2, h + s.marginY * 2, 0, watch ? "#ff321c38" : "#ff831419");
            for (let j of [-1, 1]) {
              line([195 + j * 88, h * 0.196, 195 + j * 103, h * 0.173], yellow, 5);
              line([195 + j * 90, h * 0.214, 195 + j * 114, h * 0.208], yellow, 5);
            }
          }
          iconButton("audio", 31, 30);
          iconButton("pause", 359, 30);
          rect(60, 12, 270, 36, 15, cream, ink, 2.6);
          badge(79, 30, 10, 0.1);
          label("\u7B2C " + r.stage + " \u8BFE", 122, 31, 16, ink, 66);
          line([163, 19, 163, 40], "#cfac75", 1.5);
          label("\u5403\u6389 " + r.meals + " / " + r.total + " \u4EFD", 229, 31, 16, green, 112);
          for (let j = 0; j < 2; j++) {
            c.save();
            c.translate(292 + j * 21, 30);
            c.scale(0.7, 0.73);
            c.beginPath();
            c.moveTo(0, 11);
            c.bezierCurveTo(-23, -4, -7, -16, 0, -6);
            c.bezierCurveTo(7, -16, 23, -4, 0, 11);
            c.fillStyle = j < 2 - r.strikes ? red : "#d2c8b8";
            c.fill();
            c.strokeStyle = ink;
            c.lineWidth = 1.6;
            c.stroke();
            c.restore();
          }
          const txt = r.echo ? danger ? "\u53C8\u56DE\u5934\u4E86\uFF01" : "\u518D\u770B\u4E00\u773C\u3002" : danger ? watch ? "\u5634\u6CA1\u52A8\u5427\uFF1F" : r.held ? "\u5FEB\u677E\u624B\uFF01" : "\u5618\uFF01\u522B\u56BC\uFF01" : f[0] === "turn" ? "\u55EF\uFF1F" : r.held ? "\u8C01\u5728\u56BC\uFF1F" : last && up ? "\u6700\u540E\u4E00\u4EFD\uFF01" : r.meals ? "\u522B\u4EE5\u4E3A\u6211\u778E\u3002" : first ? "\u770B\u9ED1\u677F\uFF01" : "\u4F60\u85CF\u54EA\u513F\u4E86\uFF1F";
          talk(txt, 75, h * 0.166, 113, -0.08, danger);
          if (r.cards.length) {
            r.cards.forEach((k, i) => {
              const x = 341 - i * 31;
              cardIcon(k, x, h * 0.154 + i % 2 * 4, 30);
            });
            label("\u770B\u88C5\u5907", 337 - (r.cards.length - 1) * 14, h * 0.154 + 31, 13, cream, 91, ink, 3);
            target("pack", 245, h * 0.154 - 25, 134, 70);
          } else {
            label("\u672C\u8BFE\u8D34\u7EB8", 326, h * 0.123, 13, cream, 87, ink, 3);
            sticker(r.stage - 1, 325, h * 0.19, 57, -0.1, false);
          }
          if (r.stage > 6) {
            const y = h * 0.23;
            rect(20, y - 12, 107, 25, 10, r.rules.double ? "#ff7153" : "#253445", cream, 1.6);
            label((r.rules.double ? "\u8FDE\u67E5" : r.rules.dark ? "\u7184\u706F" : "\u7B2C") + " " + (r.page + 1) + "/" + r.rules.plates.length + " \u76D8", 73, y + 1, 14, white, 97);
          }
          table(h * 0.277, h);
          tray(h * 0.309, h * 0.356);
          const n = r.stacks.length;
          const remaining = r.stacks.reduce((a, b) => a + b.length, 0);
          const sealed = r.locks.some((v, i) => v && r.locked(i) && r.stacks[i].length);
          const headline = dark ? "\u7184\u706F\uFF01\u770B\u4E0D\u89C1\u5E95\u4E0B\u4E86" : watch ? "\u53EA\u80FD\u62FF\uFF0C\u4E0D\u80FD\u5403" : danger ? "\u732B\u8981\u56DE\u5934\uFF0C\u677E\u624B\uFF01" : full ? "\u5634\u91CC\u585E\u6EE1\u4E86\uFF0C\u5148\u5403\uFF01" : msg || (!remaining ? "\u6E05\u76D8\u4E86\uFF0C\u628A\u5634\u91CC\u7684\u5403\u6389\uFF01" : room === 1 ? "\u53EA\u5269\u4E00\u683C\uFF0C\u627E\u4E00\u5BF9\u7684\u7B2C\u4E09\u4E2A\uFF01" : first ? "\u70B9\u4E09\u4E2A\u76F8\u540C\u7684\u96F6\u98DF" : r.magnetLeft ? "\u70B9\u4E24\u4EF6\u76F8\u540C\u7684\uFF0C\u7B77\u5B50\u5E2E\u4F60\u5939\uFF01" : sealed ? "\u5148\u51D1\u4E09\u4EF6\uFF0C\u6495\u5F00\u5C01\u6761" : r.stage > 6 && r.matched === r.offset ? "\u5148\u632A\u4E24\u4EF6\uFF0C\u627E\u51FA\u7B2C\u4E09\u4EF6" : r.stage >= 3 && !r.matched ? "\u5148\u62FF\u4E00\u4EF6\uFF0C\u7FFB\u51FA\u5E95\u4E0B\u7684\u7B2C\u4E09\u4EF6" : "\u62FF\u8D70\u4E0A\u5C42\uFF0C\u770B\u770B\u5E95\u4E0B\u85CF\u4E86\u5565");
          const hw = clamp(headline.length * 17 + 32, 168, 342);
          rect(195 - hw * 0.5, h * 0.289 - 16, hw, 32, 14, danger ? red : yellow, ink, 2.5);
          label(headline, 195, h * 0.289, 16, danger ? white : ink, hw - 16);
          for (let i = 0; i < n; i++) {
            const a = r.stacks[i], p = position(i, n, h);
            const depth = a.length, hi = a[depth - 1], x = p.x, y = p.y, sz = p.size;
            if (!depth) {
              oval(x, y, sz * 0.32, sz * 0.19, "#dfbd7630");
              continue;
            }
            const tilt = 0.13 * Math.sin(r.seed * 0.23 + i * 13), sway = Math.sin(clock / 370 + i) * 0.018;
            const match = r.tray.filter((v) => v === hi).length;
            if (match >= 2 || first && match > 0 || first && !r.meals && !r.tray.length && hi === 2 && !up) {
              oval(x, y, sz * 0.53, sz * 0.46, "#ffdd5866", "#ffa511", 2.1 + beat);
            }
            if (depth > 1 && !dark) {
              food(a[depth - 2], x + sz * 0.155, y + sz * 0.128, sz * 0.835, tilt + 0.42, true, 0.94);
              oval(x - 4, y + sz * 0.16, sz * 0.39, sz * 0.2, "#3f160f40");
            }
            const bump = signals[i] === void 0 ? 0 : Math.max(0, 1 - (clock - signals[i]) / 240);
            food(hi, x - (depth > 1 ? sz * 0.078 : 0), y - (depth > 1 ? sz * 0.08 : 0) - bump * 7, sz * (1 + 0.12 * bump), tilt + sway, true);
            if (depth > 1) {
              const tx = x + sz * 0.334, ty = y + sz * 0.285;
              oval(tx, ty, 11, 11, ink);
              label(depth, tx, ty, 13, white, 18);
            }
            const seal = r.locked(i);
            if (seal) {
              c.save();
              c.translate(x, y);
              c.rotate(-0.25);
              const w = sz * 0.88;
              rect(-w / 2, -12, w, 24, 5, "#ffdb52", ink, 2.4);
              for (let d of [-1, 1]) {
                line([d * (w * 0.5 - 5), -8, d * (w * 0.5 - 5), 8], "#c75d20", 2);
              }
              label("\u6D88 " + seal + " \u7EC4", 0, 0, 13, ink, w - 15);
              c.restore();
            }
            target("piece" + i, x - p.w / 2 + 1, y - p.hh / 2 + 1, p.w - 2, p.hh - 2);
          }
          if (s.peek >= 0 && r.stacks[s.peek].length) {
            const i = s.peek, a = r.stacks[i], p = position(i, n, h);
            rect(p.x - p.w * 0.47, p.y - p.hh * 0.475, p.w * 0.94, p.hh * 0.95, 14, null, "#fa571c", 4);
            const cy = h * 0.744;
            rect(15, cy - 36, 360, 72, 16, "#231b2d", cream, 2.5);
            if (dark) label("\u7184\u706F\u4E86\uFF0C\u7B49\u5B83\u8F6C\u56DE\u53BB\u518D\u770B", 195, cy, 18, cream, 329);
            else {
              label("\u4ECE\u4E0A\u5230\u4E0B", 72, cy, 16, yellow, 98);
              for (let j = 0; j < Math.min(a.length, 3); j++) {
                const xx = 154 + j * 76;
                if (j) line([xx - 42, cy - 6, xx - 35, cy, xx - 42, cy + 6], cream, 3);
                food(a[a.length - 1 - j], xx, cy, 53, 0, false);
              }
              if (a.length > 3) label("\u2026", 351, cy, 17, cream, 26);
            }
          }
          const slotY = h * 0.74, interval = r.limit === 6 ? 56 : 64, sw = Math.min(h * 0.069, interval - 5);
          if (!(s.peek >= 0 && r.stacks[s.peek].length)) {
            rect(15, slotY - sw * 0.5 - 6, 360, sw + 12, 17, "#533640", ink, 2.3);
            for (let i = 0; i < r.limit; i++) {
              const x = slot(i, r.limit), lastSlot = i === r.limit - 1;
              rect(x - sw / 2, slotY - sw / 2, sw, sw, 12, lastSlot && room === 1 ? "#ffae88" : cream, "#231626", 2);
              if (i < r.tray.length) food(r.tray[i], x, slotY, sw * 0.95, -0.07, true);
              else if (lastSlot && room === 1) label("!", x, slotY + 1, 26, "#ad171b", 26);
              else oval(x, slotY, 4, 4, "#e5cc94");
            }
          }
          for (const a of toss) {
            const t = clamp((clock - a.born) / 210, 0, 1), u = 1 - (1 - t) * (1 - t);
            food(a.k, a.x + (a.tx - a.x) * u, a.y + (a.ty - a.y) * u - 47 * Math.sin(t * Math.PI), a.n * (1 - 0.25 * t), t * 1.8, false);
          }
          if (clock - matchedAt < 480) {
            const t = (clock - matchedAt) / 480;
            c.save();
            c.globalAlpha = Math.min(1, 2 - 2 * t);
            label(shout, 195, h * 0.557 - t * 55, 33, yellow, 332, ink, 7);
            c.restore();
          }
          const by = h * 0.878, buttonText = watch ? "\u522B\u52A8\u5634\uFF01" : danger ? "\u5148\u677E\u624B\uFF01" : r.held ? "\u56BC\u56BC\u56BC\uFF01" : up ? "\u6309\u4F4F\u5077\u5403" : "\u51D1\u4E09\u4EF6\u518D\u5403";
          pill("undo", 61, by, 92, 53, "\u64A4\u56DE " + r.undos, r.canUndo ? cream : "#dfd2bf", 16);
          pill("eat", 246, by, 251, 54, buttonText, danger ? red : up ? yellow : cream, up ? 22 : 18);
          if (up) {
            for (let j = 0; j < r.queue.length; j++) food(r.queue[j], 146 + j * 27, by - 1, 32, 0.08, false);
            const progress = clamp(r.mouth / (r.biteMs * 3), 0, 1);
            rect(144, by + 14, 208, 5, 3, "#bd812d");
            rect(144, by + 14, 208 * progress, 5, 3, green);
          }
          const desc = r.rules.double && r.echo ? "\u5B83\u4F1A\u8FDE\u67E5\u4E24\u6B21\uFF01\u677E\u624B\uFF0C\u522B\u786C\u5403" : dark ? "\u7184\u706F\u65F6\u8BB0\u4F4F\u4F4D\u7F6E\uFF0C\u7B49\u5B83\u8F6C\u56DE\u53BB" : watch ? "\u732B\u76EF\u7740\u65F6\uFF0C\u53EF\u4EE5\u7EE7\u7EED\u51D1\u4E09\u4EF6" : danger ? "\u7B49\u5B83\u8F6C\u56DE\u53BB\u518D\u6309" : up ? full ? "\u5DF2\u6512\u4E24\u4EFD\uFF0C\u957F\u6309\u53EF\u4EE5\u4E00\u53E3\u6C14\u5403\u5B8C" : "\u6309\u4F4F\u5403\uFF0C\u732B\u4E00\u56DE\u5934\u5C31\u677E\u624B" : room === 1 ? "\u51D1\u4E0D\u6210\u4E09\u4EF6\u5C31\u4F1A\u585E\u6EE1\uFF0C\u8BD5\u8BD5\u64A4\u56DE" : first ? "\u4E09\u4E2A\u4E00\u6837\u7684\u4F1A\u81EA\u52A8\u51D1\u6210\u4E00\u4EFD" : r.stage >= 7 ? "\u957F\u6309\u96F6\u98DF\u770B\u4E09\u5C42\uFF0C\u677E\u624B\u4E0D\u4F1A\u62FF\u8D70" : r.undos ? "\u683C\u5B50\u6EE1\u4E86\u4F1A\u81EA\u52A8\u7528\u6389\u4E00\u6B21\u64A4\u56DE" : "\u522B\u628A\u683C\u5B50\u585E\u6EE1\uFF0C\u64A4\u56DE\u7528\u5B8C\u4E86";
          label(s.peek >= 0 ? "\u677E\u624B\u6536\u8D77\uFF0C\u8F7B\u70B9\u624D\u4F1A\u62FF\u8D70" : desc, 195, h * 0.961, 15, ink, 357, cream, 4);
        }
        function result(s) {
          const { r, h, clock, win, practice, at, friend } = s;
          const yes = r.end === "clear", milestone = r.stage % 6 === 0;
          const time = clock - at;
          const a = clamp(time / 500, 0, 1);
          const title = yes ? friend ? "\u7B2C " + r.stage + " \u8BFE\uFF0C\u62FF\u4E0B\uFF01" : practice ? "\u8865\u8003\u901A\u8FC7\uFF01" : milestone ? "\u7B2C " + Math.floor(r.stage / 6) + " \u518C\uFF0C\u96C6\u9F50\u4E86\uFF01" : "\u7B2C " + r.stage + " \u8BFE\uFF0C\u6E05\u76D8\uFF01" : r.end === "full" ? "\u53E3\u888B\u6491\u7206\u4E86\uFF01" : "\u6293\u5230\u73B0\u884C\uFF01";
          table(h * 0.456, h);
          label(title, 195, h * 0.099, 34, yellow, 357, ink, 7, "900");
          if (yes) {
            const x = 195, y = h * 0.303;
            for (let j = 0; j < 11; j++) {
              const an = j * 6.283 / 11 + clock * 35e-5;
              badge(x + Math.cos(an) * h * 0.169, y + Math.sin(an) * h * 0.126, j % 2 ? 6 : 10, an);
            }
            sticker(r.stage - 1, x, y, h * 0.329 * (0.7 + 0.3 * a + 0.12 * Math.sin(a * Math.PI)), 0.085 * Math.sin(clock * 3e-3), win.stars === 2);
          } else cat("caught", Math.min(11, Math.floor(time / 52)), 195, h * 0.131, h * 0.457);
          panel2(30, h * 0.456, 330, h * 0.199);
          label(yes ? friend ? "\u8DF3\u7EA7\u6311\u6218\u6210\u529F\uFF01" : (win.better ? win.stars === 2 ? "\u91D1\u8D34\u5230\u624B\uFF01" : "\u65B0\u8D34\u7EB8\uFF01" : "\u8D34\u7EB8\u5DF2\u5165\u518C  ") + stickerTitle(r.stage - 1) : "\u8FD8\u5DEE " + (r.total - r.meals) + " \u4EFD\u5C31\u80FD\u6E05\u76D8", 195, h * 0.501, 24, yes ? "#b12e1d" : ink, 307);
          label(yes ? "\u5403\u5B8C " + r.meals + " \u4EFD   \xB7   \u88AB\u6293 " + r.strikes + " \u6B21   \xB7   " + (r.undoUsed ? "\u7528\u8FC7\u64A4\u56DE" : "\u6CA1\u7528\u64A4\u56DE") : r.end === "full" ? "\u5148\u51D1\u51FA\u4E00\u5BF9\uFF0C\u518D\u7FFB\u4E0B\u9762\u90A3\u5C42\u3002" : "\u732B\u8F6C\u5934\u65F6\u677E\u624B\uFF0C\u5634\u91CC\u7684\u8FDB\u5EA6\u4F1A\u4FDD\u7559\u3002", 195, h * 0.558, 15, ink, 298);
          label(yes ? friend ? "\u6311\u6218\u5C40\u4E0D\u5F71\u54CD\u4F60\u7684\u95EF\u5173\u548C\u8D34\u7EB8" : practice ? "\u8D34\u7EB8\u5DF2\u4FDD\u5B58\uFF0C\u4E3B\u7EBF\u8FDB\u5EA6\u4E0D\u53D8" : r.stage >= 6 ? "\u4E0B\u4E00\u8BFE \xB7 " + brief(r.stage + 1) : win.stars === 2 ? "\u96F6\u6293\u5305\uFF0C\u96F6\u64A4\u56DE\u3002\u4F60\u6709\u70B9\u4E1C\u897F\u3002" : "\u4E0D\u88AB\u6293\u3001\u4E0D\u64A4\u56DE\uFF0C\u53EF\u4EE5\u8865\u62FF\u91D1\u8D34" : "\u88C5\u5907\u90FD\u8FD8\u5728\uFF0C\u8FD9\u4E00\u8BFE\u53EF\u4EE5\u63A5\u7740\u8BD5", 195, h * 0.606, 14, green, 302);
          pill(yes ? friend ? "climb" : practice ? "album" : "draft" : "redo", 195, h * 0.738, 296, 51, yes ? friend ? "\u63A5\u7740\u6311\u6218\u7B2C " + (r.stage + 1) + " \u8BFE" : practice ? "\u56DE\u8D34\u7EB8\u518C" : r.stage >= 6 ? "\u6311\u88C5\u5907\uFF0C\u53BB\u7B2C " + (r.stage + 1) + " \u8BFE" : "\u62BD\u4E09\u5F20\uFF0C\u6311\u4E00\u5F20\uFF01" : "\u539F\u76D8\u518D\u6765\u4E00\u6B21", red, 21);
          if (yes && !practice) pill("album", 113, h * 0.842, 140, 40, "\u8D34\u7EB8\u518C " + school.count, cream, 16);
          else if (yes || friend) pill(friend ? "learn" : "redo", 113, h * 0.842, 140, 40, friend ? "\u6211\u7684\u95EF\u5173" : "\u539F\u76D8\u518D\u6765", cream, 16);
          else pill("reroll", 113, h * 0.842, 140, 40, "\u6362\u76D8\u8BD5\u8BD5", yellow, 17);
          pill("courseShare", 276, h * 0.842, 146, 40, "\u53EB\u540C\u684C\u6765", yellow, 17);
          pill("home", 195, h * 0.938, 139, 34, "\u56DE\u5230\u6559\u5BA4", cream, 15);
        }
        function draft(s) {
          const { h, replace, clock } = s, swap = school.cards.length === 3;
          table(h * 0.329, h);
          label(school.level >= 6 ? "\u7B2C " + (school.level + 1) + " \u8BFE \xB7 " + lessonName(school.level + 1) : "\u8BFE\u95F4\uFF01\u6311\u4EF6\u88C5\u5907", 195, h * 0.087, 33, yellow, 352, ink, 7);
          label(school.level >= 6 ? brief(school.level + 1) : swap ? "\u88C5\u5907\u6EE1\u4E86\u3002\u5148\u9009\u4E0B\u65B9\u8981\u6362\u6389\u7684\u5361" : "\u9009\u4E00\u5F20\u5E26\u8FDB\u7B2C " + (school.level + 1) + " \u8BFE\uFF0C\u6700\u591A\u5E26\u4E09\u5F20", 195, h * 0.152, 16, cream, 360, ink, 3);
          const choices = school.choices;
          choices.forEach((k, i) => {
            const spec = CARDS[k], x = 25, y = h * (0.216 + i * 0.164), w = 340, hh = h * 0.134;
            panel2(x, y, w, hh, cream);
            rect(x + 10, y + 9, 72, hh - 18, 13, spec.color, ink, 2);
            cardIcon(k, 71, y + hh / 2 + Math.sin(clock * 6e-3 + i) * 2, 64);
            const combo = pairFor(k, school.cards.filter((v) => !swap || v !== replace));
            label(spec.name, 191, y + hh * (combo ? 0.24 : 0.32), 22, ink, 163);
            label(spec.desc, 229, y + hh * (combo ? 0.535 : 0.7), 15, ink, 233);
            if (combo) {
              rect(113, y + hh * 0.663, 236, hh * 0.26, 9, "#bbf3c6");
              label("\u8054\u52A8 \xB7 " + combo.text, 231, y + hh * 0.795, 13, green, 227);
            }
            line([x + w - 33, y + hh * 0.21, x + w - 24, y + hh * 0.3, x + w - 33, y + hh * 0.39], ink, 3);
            target("take" + i, x, y, w, hh);
          });
          if (swap) {
            label("\u5C06\u6362\u6389\u300C" + CARDS[replace].name + "\u300D\xB7 \u70B9\u5176\u4ED6\u5361\u6539\u9009", 195, h * 0.73, 15, ink, 345, cream, 4);
            school.cards.forEach((k, i) => pill("replace" + i, 77 + i * 118, h * 0.8, 107, 38, CARDS[k].name, k === replace ? yellow : cream, 15));
            pill("skip", 195, h * 0.915, 240, 43, "\u4FDD\u7559\u88C5\u5907\uFF0C\u53BB\u7B2C " + (school.level + 1) + " \u8BFE", cream, 16);
          } else {
            label("\u5DF2\u88C5\u5907", 195, h * 0.734, 17, ink, 343, cream, 4);
            if (school.cards.length) school.cards.forEach((k, i) => {
              const x = 195 + (i - (school.cards.length - 1) / 2) * 123;
              cardIcon(k, x, h * 0.809, 43);
              label(CARDS[k].name, x, h * 0.863, 14, ink, 116, cream, 3);
            });
            else label("\u7A7A\u7A7A\u5982\u4E5F\uFF0C\u5C31\u5DEE\u4F60\u70B9\u4E00\u5F20\u3002", 195, h * 0.817, 16, green, 324, cream, 4);
            pill("home", 195, h * 0.94, 191, 33, "\u5148\u56DE\u6559\u5BA4\uFF0C\u7A0D\u540E\u9009", cream, 15);
          }
        }
        function album(s) {
          const { h, choose, clock } = s;
          table(h * 0.368, h);
          label("\u732B\u8001\u5E08\u8D34\u7EB8\u518C", 193, h * 0.088, 33, yellow, 296, ink, 6);
          iconButton("close", 351, h * 0.079);
          const book = Math.floor(choose / 6), start = book * 6, section = school.badges.slice(start, start + 6);
          label("\u7B2C " + (book + 1) + " \u518C   \xB7   " + section.filter(Boolean).length + "/6   \xB7   \u91D1\u8D34 " + section.filter((v) => v === 2).length, 195, h * 0.155, 16, cream, 233, ink, 3);
          if (book > 0) pill("pagePrev", 48, h * 0.155, 58, 29, "\u4E0A\u518C", cream, 14);
          if (book <= Math.floor((school.level - 1) / 6)) pill("pageNext", 342, h * 0.155, 58, 29, "\u4E0B\u518C", yellow, 14);
          panel2(16, h * 0.202, 358, h * 0.538, "#fff9e8");
          for (let j = 0; j < 15; j++) line([22, h * (0.224 + j * 0.035), 365, h * (0.224 + j * 0.035)], "#95cff080", 1);
          for (let j = 0; j < 6; j++) {
            const i = start + j, x = 81 + j % 3 * 114, y = h * (0.323 + Math.floor(j / 3) * 0.237), v = school.badges[i];
            if (i === choose) rect(x - 54, y - h * 0.093, 108, h * 0.197, 15, "#ffe58a", "#d89524", 2.3);
            if (v) sticker(i, x, y - 8, Math.min(105, h * 0.137), i === choose ? 0.07 * Math.sin(clock / 303) : -0.08 + i * 0.035, v === 2);
            else {
              oval(x, y - 8, 42, 40, "#eddfc0", "#c6ac77", 1.6);
              label("?", x, y - 7, 38, "#b6996b", 59);
            }
            label(v ? stickerTitle(i) : "\u7B2C " + (i + 1) + " \u8BFE", x, y + h * 0.071, 15, v ? ink : "#77654a", 105);
            if (school.pin === i) {
              badge(x + 39, y - 40, 11, 0.16);
            }
            target("badge" + i, x - 54, y - h * 0.093, 108, h * 0.197);
          }
          const has = school.badges[choose];
          label(!has ? "\u901A\u5173\u7B2C " + (choose + 1) + " \u8BFE\uFF0C\u5C31\u80FD\u62FF\u5230\u300C" + stickerTitle(choose) + "\u300D" : has === 2 ? "\u91D1\u8D34\u5230\u624B\uFF01\u672C\u8BFE\u6CA1\u88AB\u6293\uFF0C\u4E5F\u6CA1\u7528\u64A4\u56DE\u3002" : "\u4E0D\u88AB\u6293\u3001\u4E0D\u64A4\u56DE\uFF0C\u80FD\u628A\u8FD9\u5F20\u5347\u7EA7\u4E3A\u91D1\u8D34\u3002", 195, h * 0.79, 15, ink, 352, cream, 4);
          if (has) {
            pill("pin", 114, h * 0.867, 158, 43, school.pin === choose ? "\u4ECE\u9996\u9875\u53D6\u4E0B" : "\u8D34\u5230\u9996\u9875", yellow, 17);
            pill("practice", 278, h * 0.867, 144, 43, has === 2 ? "\u518D\u73A9\u8FD9\u8BFE" : "\u518D\u6218\u62FF\u91D1\u8D34", red, 16);
          } else pill("learn", 195, h * 0.867, 254, 43, school.pending ? "\u53BB\u6311\u88C5\u5907" : "\u53BB\u7B2C " + school.level + " \u8BFE", red, 18);
          pill("close", 195, h * 0.958, 139, 30, "\u8FD4\u56DE", cream, 15);
        }
        function jump(s) {
          const { h, clock } = s;
          table(h * 0.32, h);
          iconButton("close", 350, h * 0.083);
          label("\u6562\u8DF3\u5230\u7B2C\u51E0\u8BFE\uFF1F", 178, h * 0.09, 31, yellow, 301, ink, 6);
          label("\u7A7A\u624B\u6311\u6218\uFF0C\u8F93\u8D62\u90FD\u4E0D\u6539\u4F60\u7684\u4E3B\u7EBF\u5B58\u6863", 195, h * 0.166, 16, cream, 355, ink, 3);
          const list = [[7, "\u52A0\u9910\u65F6\u95F4", "\u4E24\u76D8\u8FDE\u4E0A\uFF0C\u5F97\u5148\u632A\u5F00\u4E24\u4EF6", 6], [12, "\u7A81\u51FB\u68C0\u67E5", "\u6495\u5F00\u5C01\u6761\uFF0C\u5F53\u5FC3\u732B\u6740\u56DE\u9A6C\u67AA", 11], [30, "\u540E\u6392\u9AD8\u624B", "\u591A\u76D8\u8FDE\u67E5\uFF0C\u53CD\u5E94\u65F6\u95F4\u66F4\u77ED", 9], [60, "\u5730\u72F1\u665A\u81EA\u4E60", "\u5C01\u6761\u66F4\u591A\uFF0C\u6162\u6162\u60F3\uFF0C\u5FEB\u70B9\u5403", 10]];
          list.forEach(([n, name, tip, k], i) => {
            const y = h * (0.227 + 0.162 * i), hh = h * 0.133, x = 24, w = 342;
            panel2(x, y, w, hh, i === 3 ? "#ffdda9" : cream);
            sticker(k, 71, y + hh * 0.5, Math.min(hh * 0.92, 83), 0.07 * Math.sin(clock / 380 + i), false);
            label("\u7B2C " + n + " \u8BFE \xB7 " + name, 216, y + hh * 0.33, 19, ink, 197);
            label(tip, 220, y + hh * 0.69, 14, green, 212);
            line([337, y + hh * 0.42, 345, y + hh * 0.5, 337, y + hh * 0.58], ink, 3);
            target("hard" + n, x, y, w, hh);
          });
          pill("home", 195, h * 0.93, 188, 40, "\u56DE\u5230\u6211\u7684\u8FDB\u5EA6", yellow, 17);
        }
        function guide(s) {
          const { h, r, pack, friend } = s, y = h * 0.5 - 234;
          rect(-s.marginX, -s.marginY, 390 + s.marginX * 2, h + s.marginY * 2, 0, "rgba(9,23,29,.68)");
          panel2(19, y, 352, 468);
          iconButton("close", 333, y + 34);
          label(pack ? "\u8FD9\u8282\u8BFE\u7684\u88C5\u5907" : "\u6E05\u7A7A\u8BFE\u684C\u600E\u4E48\u73A9\uFF1F", 179, y + 48, 23, ink, 252);
          const rules = [["\u70B9\u4E09\u4E2A\u76F8\u540C\u7684", "\u6BCF\u51D1\u4E09\u4EF6\u5C31\u88C5\u6210\u4E00\u4EFD\uFF0C\u6700\u591A\u6512\u4E24\u4EFD\u3002"], ["\u770B\u51C6\u518D\u62FF", "\u683C\u6EE1\u81EA\u52A8\u64A4\u56DE\u3002\u6B21\u6570\u8017\u5C3D\u5C31\u8981\u91CD\u6765\u3002"], ["\u732B\u80CC\u5BF9\u4F60\uFF0C\u6309\u4F4F\u5403", "\u56DE\u5934\u5C31\u677E\u624B\uFF0C\u5634\u91CC\u7684\u8FDB\u5EA6\u8FD8\u5728\u3002"], ["\u4E00\u76F4\u5F80\u540E\u95EF", "\u6BCF\u516D\u8BFE\u96C6\u4E00\u518C\uFF0C\u88C5\u5907\u63A5\u7740\u7528\u3002"]];
          if (pack) {
            r.cards.forEach((k, i) => {
              const a = CARDS[k], cy = y + 108 + i * 99;
              cardIcon(k, 68, cy, 51);
              label(a.name, 222, cy - 14, 20, ink, 218);
              label(a.desc, 222, cy + 10, 13, ink, 231);
              const info = { magnet: "\u8FD8\u80FD\u5939 " + r.magnetLeft + " \u6B21 \xB7 \u80FD\u7A7F\u5C01\u6761", shield: "\u8FD8\u80FD\u6321 " + r.shieldLeft + " \u6B21", rewind: "\u53EF\u64A4\u56DE " + r.undos + " \u6B21", buddy: "\u8FD8\u5DEE " + (r.buddyEvery - r.matched % r.buddyEvery) + " \u4EFD\u89E6\u53D1", speed: "\u5403\u4E00\u4EFD\u53EA\u8981 0.63 \u79D2", pocket: "\u5171 " + r.limit + " \u4E2A\u683C\u5B50" };
              label(info[k], 222, cy + 31, 13, green, 228);
            });
            const combo = r.cards.map((k) => pairFor(k, r.cards)).find(Boolean);
            if (combo) label("\u8054\u52A8 \xB7 " + combo.text, 195, y + 365, 15, green, 306);
            if (!r.cards.length) label("\u7B2C\u4E00\u8BFE\u8FC7\u5173\u5C31\u80FD\u6311\u88C5\u5907\u3002", 195, y + 160, 18, ink, 300);
          } else rules.forEach((rule, i) => {
            const cy = y + 111 + 76 * i;
            food([2, 5, 1, 3][i], 62, cy, 49, -0.13, true);
            label(rule[0], 212, cy - 12, 18, ink, 245);
            label(rule[1], 211, cy + 15, 14, "#604438", 263);
          });
          pill(pack ? "resume" : "start", 195, y + 412, 261, 47, pack ? "\u7EE7\u7EED\u5077\u5403" : "\u61C2\u4E86\uFF0C\u5F00\u5403\uFF01", red, 19);
        }
        return { board, result, draft, album, sticker, guide, jump };
      }
      module.exports = { make: make2, position, slot };
    }
  });

  // project/play.js
  var require_play = __commonJS({
    "project/play.js"(exports, module) {
      "use strict";
      var { Round, names } = require_round();
      var { Desk } = require_desk();
      var classroom = require_classroom();
      var { brief } = require_endless();
      var { School, CARDS, lessonName, pairFor, seed: newSeed } = require_school();
      var ink = "#21192b";
      var cream = "#fff8e0";
      var yellow = "#ffdb33";
      var red = "#ff4938";
      var green = "#096342";
      var white = "#ffffff";
      var clamp = (n, a, b) => Math.max(a, Math.min(b, n));
      var sprites = ["room", "idle", "turn", "teach", "caught"].concat(names.map((v, i) => "f" + i), Array.from({ length: 12 }, (_, i) => "s" + i));
      var foodCaption = ["\u518D\u6765\u4E00\u7247\uFF01", "\u4E00\u53E3\u95F7\uFF01", "\u560E\u5623\u8106\uFF01", "\u7CD6\u5206\u7206\u8868", "\u5428\u5428\u5428", "\u5494\u5693\uFF01", "\u771F\u9999\uFF01", "\u70AB\u6211\u5634\u91CC"];
      var toNumber = (n, lo, hi) => /^\d{1,10}$/.test(String(n)) && +n >= lo && +n <= hi ? +n : null;
      function init(api) {
        const canvas2 = api.canvas, c = canvas2.getContext("2d"), imgs = {}, loaded = {}, failed = {};
        let W, H, S, X, Y, worldW, worldH, dpr, buttons = [], round = null, mode = "loading", paused = false, sleeping = false, destroyed = false;
        let clock = 0, last = api.now(), mouse = null, downKey = "", burst = [], toss = [], message = "", msgEnd = 0, shakeTime = -1e3, headTime = -1e3, wrong = -1, wrongT = 0;
        let grin = 0, scoreTime = -1e3, flash = -1e3, beatMark = -1e3, queuedShare = null, joke = 0, stop, loop, previous = -1, lastSound = -999, firstDraw = 0;
        let soundMode = api.get("quiet") ? "off" : api.get("effectsOnly") ? "fx" : "all", soundTipUntil = 0, best = Number(api.get("best")) || 0;
        const soundTicks = {}, soundLabels = { all: "\u97F3\u4E50\u548C\u97F3\u6548\u5DF2\u5F00\u542F", fx: "\u53EA\u7559\u97F3\u6548", off: "\u5168\u90E8\u9759\u97F3" };
        const query = api.query || {};
        let rival = toNumber(query.beat, 0, 99999), keySeed = toNumber(query.seed, 1, 2147483646);
        const school = new School(api), art = classroom.make({ c, rect, line, oval, label, food, cat, pill, badge, iconButton, table, tray, talk, target, imgs, loaded, school });
        const keys = Object.keys(CARDS);
        function parseVisit(q) {
          const id = q && toNumber(q.desk, 1, 2147483646), level = q && toNumber(q.lesson, 1, 2147483646);
          if (!id || !level) return null;
          return { seed: id, stage: level, cards: Array.from(new Set(String(q.gear || "").slice(0, 3).split("").filter((k) => /^[0-5]$/.test(k)).map((i) => keys[+i]))) };
        }
        let visitor = parseVisit(query), classic = !!keySeed && !visitor, practice = false, friend = false, win = null, at = 0, matchedAt = -1e4, shout = "", signals = {}, choose = 0, replace = "", returnMode = "home", pack = false, powerAt = -1e4;
        function isCourse() {
          return round instanceof Desk;
        }
        function courseState() {
          const peek = mouse && clock - mouse.since >= 320 && downKey.startsWith("piece") ? +downKey.slice(5) : -1;
          return {
            peek,
            r: round,
            h: worldH,
            clock,
            beat: beat(),
            msg: msgEnd > clock ? message : "",
            matchedAt,
            shout,
            signals,
            burst,
            toss,
            marginX: X / S,
            marginY: Y / S,
            win,
            at,
            practice,
            replace,
            choose,
            pack,
            f: isCourse() ? teacherFrame() : null,
            friend
          };
        }
        function launch(stage, id, cards, trial, isFriend) {
          mode = "game";
          paused = false;
          pack = false;
          mouse = null;
          downKey = "";
          burst = [];
          toss = [];
          msgEnd = 0;
          signals = {};
          win = null;
          powerAt = matchedAt = -1e4;
          practice = !!trial;
          friend = !!isFriend;
          round = new Desk({ stage, seed: id, cards: cards.slice(), emit: deskEvent });
          last = api.now();
          music2();
          snd("flip");
          if (stage > 1) note(stage > 6 ? brief(stage) : lessonName(stage) + " \xB7 \u5403\u5149 " + round.total + " \u4EFD", stage > 6 ? 2300 : 1450);
        }
        function draft() {
          mode = "draft";
          paused = false;
          pack = false;
          burst = [];
          toss = [];
          replace = school.cards[0] || "";
          music2();
          snd("flip");
        }
        function learn() {
          visitor = null;
          classic = false;
          if (school.pending) {
            draft();
            return;
          }
          launch(school.level, school.seed, school.cards, false, false);
        }
        function start() {
          if (visitor) launch(visitor.stage, visitor.seed, visitor.cards, true, true);
          else if (classic) newGame();
          else learn();
        }
        function deskEvent(k, d) {
          const r = round, h = worldH;
          if (k === "pick") {
            const p = classroom.position(d.i, r.stacks.length, h);
            signals[d.i] = clock;
            toss.push({ k: d.k, x: p.x, y: p.y, tx: classroom.slot(d.slot, r.limit), ty: h * 0.74, n: p.size, born: clock });
            snd("flip");
            confetti(p.x, p.y, 6, false);
            msgEnd = 0;
          } else if (k === "pull") {
            const p = classroom.position(d.i, r.stacks.length, h);
            signals[d.i] = clock;
            toss.push({ k: d.k, x: p.x, y: p.y, tx: 195, ty: h * 0.74, n: p.size, born: clock });
          } else if (k === "pair") {
            powerAt = matchedAt = clock;
            shout = pairFor(d.id, r.cards).say;
            note(shout, 1200);
            confetti(195, h * 0.58, 26, true);
          } else if (k === "match") {
            snd("win");
            api.buzz("light");
            confetti(195, h * 0.74, 31, true);
            if (clock - powerAt > 120) {
              shout = names[d.k] + "\u4E09\u8FDE\uFF01";
              matchedAt = clock;
            }
            note("\u51D1\u9F50\u4E86\uFF0C\u6309\u4F4F\u5077\u5403\uFF01", 1070);
          } else if (k === "undo") {
            r.undoUsed = true;
            toss = [];
            signals[d.i] = clock;
            snd("flip");
            note(d.auto ? "\u6EE1\u4E86\uFF01\u5DF2\u81EA\u52A8\u64A4\u56DE\u4E00\u6B21" : "\u64A4\u56DE\u4E86" + names[d.k], 1150);
          } else if (k === "power") {
            const a = CARDS[d.id];
            powerAt = matchedAt = clock;
            shout = d.id === "buddy" && r.buddyEvery === 2 ? "\u8FD9\u4EFD\u4E5F\u5F52\u6211\uFF01" : a.say;
            note(a.name + "\u751F\u6548\u4E86", 1050);
            confetti(189, h * 0.5, 23, true);
            snd("win");
          } else if (k === "page") {
            shout = "\u7B2C " + d.n + " \u76D8\uFF0C\u63A5\u7740\u6765\uFF01";
            matchedAt = clock;
            toss = [];
            signals = {};
            note("\u7B2C " + d.n + " \u76D8 \xB7 \u5171 " + r.rules.plates.length + " \u76D8", 1400);
            confetti(195, h * 0.45, 29, true);
            snd("flip");
          } else if (k === "unseal") {
            note("\u5C01\u6761\u6495\u6389\u4E86\uFF01", 1050);
            confetti(195, h * 0.4, 15, false);
          } else if (k === "blocked") {
            note(d.reason === "sealed" ? "\u518D\u6D88 " + d.left + " \u7EC4\u5C31\u80FD\u6495\u5F00" : d.reason === "queue" ? "\u5148\u6309\u4F4F\u5403\u6389\u4E00\u4EFD" : "\u5148\u70B9\u4E09\u4E2A\u4E00\u6837\u7684\uFF01", 1070);
            snd("flip");
          } else if (k === "bite") {
            snd("bite");
            confetti(250, h * 0.84, 14, false);
            api.buzz("light");
            note(foodCaption[d.k], 410);
          } else if (k === "combo") {
            snd("win");
            confetti(227, h * 0.67, 28, true);
            note("\u5403\u5B8C " + r.meals + " \u4EFD\uFF0C\u8FD8\u5269 " + (r.total - r.meals) + " \u4EFD", 1e3);
          } else if (k === "end") {
            mouse = null;
            downKey = "";
            paused = false;
            mode = "result";
            at = clock;
            toss = [];
            msgEnd = 0;
            music2();
            if (d.reason === "clear") {
              if (friend) win = { before: 0, stars: r.strikes || r.undoUsed ? 1 : 2, better: false };
              else win = school.win(r, practice);
              snd("win");
              confetti(195, h * 0.39, 80, true);
            } else if (d.reason === "full") snd("caught");
          } else event(k, d);
        }
        function courseInvite() {
          const r = isCourse() ? round : null;
          const s = r ? r.stage : visitor ? visitor.stage : school.level;
          const id = r ? r.seed : visitor ? visitor.seed : school.seed;
          const cards = r ? r.cards : visitor ? visitor.cards : school.cards;
          return { title: "\u7B2C " + s + " \u8BFE\uFF0C\u732B\u4E00\u56DE\u5934\u5C31\u677E\u624B\u3002\u80FD\u628A\u8FD9\u684C\u96F6\u98DF\u5403\u5149\u5417\uFF1F", lesson: s, desk: id, gear: cards.map((k) => keys.indexOf(k)).join(""), beat: null };
        }
        function openAlbum() {
          returnMode = mode === "result" ? "result" : "home";
          choose = returnMode === "result" && round && !friend ? round.stage - 1 : Math.max(0, school.level - 1 - Number(!school.pending && school.level > 1));
          mode = "album";
          snd("flip");
        }
        function extra(id) {
          if (id.startsWith("piece") && mode === "game" && !paused && isCourse()) {
            round.pick(+id.slice(5));
            return true;
          }
          if (id.startsWith("badge") && mode === "album") {
            choose = +id.slice(5);
            snd("flip");
            return true;
          }
          if (id.startsWith("replace") && mode === "draft") {
            replace = school.cards[+id.slice(7)];
            snd("flip");
            return true;
          }
          if ((id.startsWith("take") || id === "skip") && mode === "draft") {
            const k = id === "skip" ? id : school.choices[+id.slice(4)];
            if (school.next(k, replace)) {
              learn();
              if (k !== "skip") {
                note("\u5DF2\u88C5\u5907\u300C" + CARDS[k].name + "\u300D", 1750);
                confetti(308, worldH * 0.159, 18, false);
              }
            }
            return true;
          }
          switch (id) {
            case "classic":
              classical();
              break;
            case "learn":
              learn();
              break;
            case "undo":
              if (!round.undo()) note(round.undos ? "\u8FD8\u6CA1\u6709\u80FD\u64A4\u56DE\u7684\u96F6\u98DF" : "\u64A4\u56DE\u6B21\u6570\u7528\u5B8C\u4E86", 900);
              break;
            case "draft":
              draft();
              break;
            case "album":
              openAlbum();
              break;
            case "pagePrev":
              choose = Math.max(0, (Math.floor(choose / 6) - 1) * 6);
              snd("flip");
              break;
            case "pageNext":
              choose = Math.min(Math.floor(school.level / 6) * 6 + 6, (Math.floor(choose / 6) + 1) * 6);
              snd("flip");
              break;
            case "jump":
              mode = "jump";
              snd("flip");
              break;
            case "hard7":
            case "hard12":
            case "hard30":
            case "hard60":
              visitor = null;
              classic = false;
              launch(+id.slice(4), newSeed(), [], true, true);
              break;
            case "climb":
              launch(round.stage + 1, newSeed(), round.cards, true, true);
              break;
            case "pin":
              school.pin = school.pin === choose ? -1 : choose;
              school.save();
              snd("win");
              back();
              break;
            case "practice":
              if (school.badges[choose]) launch(choose + 1, newSeed(), school.cards, true, false);
              break;
            case "redo":
              launch(round.stage, round.seed, round.cards, practice, friend);
              break;
            case "reroll":
              if (!practice) school.change();
              launch(round.stage, practice ? newSeed() : school.seed, round.cards, practice, friend);
              break;
            case "pack":
              pause();
              pack = true;
              break;
            case "courseShare":
              api.share(courseInvite());
              break;
            case "home":
              visitor = null;
              classic = false;
              keySeed = null;
              rival = null;
              back();
              break;
            case "close":
              if (mode === "album") {
                mode = returnMode;
                snd("flip");
              } else if (paused) {
                pack = false;
                resume();
              } else back();
              break;
            default:
              return false;
          }
          return true;
        }
        function classical() {
          visitor = null;
          classic = true;
          keySeed = null;
          rival = null;
          newGame();
        }
        function setSize() {
          const o = api.size(), scale = Math.min(2.75, Math.max(1, o.dpr || 1));
          W = o.width;
          H = o.height;
          dpr = scale;
          canvas2.width = Math.round(W * dpr);
          canvas2.height = Math.round(H * dpr);
          let space = H - o.top - o.bottom;
          S = Math.min(W / 390, space / 700);
          worldH = clamp(space / S, 700, 930);
          worldW = W / S;
          X = (W - 390 * S) / 2;
          Y = o.top + (space - worldH * S) / 2;
        }
        function load(k) {
          const img = api.image();
          delete failed[k];
          imgs[k] = img;
          img.onload = () => {
            loaded[k] = true;
            if (sprites.every((v) => loaded[v]) && mode === "loading") {
              mode = "home";
              firstDraw = clock;
            }
          };
          img.onerror = () => {
            failed[k] = true;
          };
          img.src = api.path + "assets/" + k + (k === "room" ? ".jpg" : ".png");
        }
        function beat() {
          return Math.sin(clock * Math.PI * 2 * 112.5 / 6e4);
        }
        function snd(s) {
          if (soundMode === "off" || sleeping || clock - soundTicks[s] < 32) return;
          soundTicks[s] = clock;
          api.sound(s);
        }
        function music2() {
          api.music(soundMode === "all" && !paused && !sleeping && mode === "game" && round && !round.end);
        }
        function cycleSound() {
          soundMode = soundMode === "all" ? "fx" : soundMode === "fx" ? "off" : "all";
          api.set("effectsOnly", soundMode === "fx");
          api.set("quiet", soundMode === "off");
          soundTipUntil = clock + 1300;
          music2();
          if (soundMode === "off") api.silence();
          else snd("flip");
        }
        function newGame() {
          mode = "game";
          paused = false;
          mouse = null;
          downKey = "";
          burst = [];
          toss = [];
          msgEnd = 0;
          shakeTime = -999;
          flash = -999;
          wrong = -1;
          round = new Round(keySeed || 1 + Math.floor(Math.random() * 2147483646), event);
          last = api.now();
          music2();
          snd("flip");
        }
        function back() {
          practice = false;
          friend = false;
          pack = false;
          mode = "home";
          mouse = null;
          round = null;
          paused = false;
          burst = [];
          toss = [];
          joke = 0;
          msgEnd = 0;
          music2();
        }
        function pause() {
          if (mode !== "game" || paused || round.end) return;
          paused = true;
          mouse = null;
          round.up();
          music2();
        }
        function resume() {
          pack = false;
          paused = false;
          mouse = null;
          last = api.now();
          music2();
        }
        function hide() {
          sleeping = true;
          pause();
          api.music(false);
          api.silence();
        }
        function show(q) {
          sleeping = false;
          last = api.now();
          let seed = q && toNumber(q.seed, 1, 2147483646);
          const incoming = parseVisit(q);
          if (incoming && (!round || round.end) && (!visitor || visitor.seed !== incoming.seed || visitor.stage !== incoming.stage || visitor.cards.join() !== incoming.cards.join())) {
            visitor = incoming;
            classic = false;
            keySeed = rival = null;
            if (mode !== "loading") back();
            return;
          }
          const beat2 = q && toNumber(q.beat, 0, 99999);
          if (seed && (!round || round.end) && (seed !== keySeed || beat2 !== rival)) {
            visitor = null;
            classic = true;
            keySeed = seed;
            rival = beat2;
            if (mode !== "loading") back();
          }
        }
        function sharing() {
          if (isCourse() || !round && !classic) return courseInvite();
          const end = !!(round && round.end);
          if (!round && !keySeed) keySeed = 1 + Math.floor(Math.random() * 2147483646);
          return { title: end ? "\u6211\u5728\u732B\u8001\u5E08\u773C\u76AE\u5E95\u4E0B\u5077\u5403\u4E86 " + round.bites + " \u53E3\uFF0C\u62FF\u4E86 " + round.score + " \u5206\uFF01\u4F60\u6765\uFF1F" : "\u4E0A\u8BFE\u5077\u5403\u96F6\u98DF\uFF0C\u732B\u4E00\u56DE\u5934\u5C31\u677E\u624B\uFF01", seed: round ? round.seed : keySeed, beat: end ? round.score : null };
        }
        function note(s, ms) {
          message = s;
          msgEnd = clock + ms;
        }
        function confetti(x, y, n, big) {
          for (let i = 0; i < n; i++) {
            const theta = Math.random() * Math.PI * 2, v = 1 + Math.random() * 4;
            burst.push({ x, y, vx: Math.cos(theta) * v * (big ? 1.8 : 1), vy: -2 + Math.sin(theta) * v - (big ? 3 : 0), rot: Math.random() * 6, c: [red, yellow, "#7befe1", cream, "#ff90bb"][i % 5], size: big ? 5 + Math.random() * 4 : 2 + Math.random() * 4, born: clock, life: big ? 1200 : 480 });
          }
        }
        function event(kind, data) {
          if (kind === "miss") {
            wrong = data.item.id;
            wrongT = clock;
            note("\u8981\u627E" + names[round.needed[0]] + "\uFF01", 690);
            if (clock - lastSound > 220) {
              snd("flip");
              lastSound = clock;
            }
          } else if (kind === "pick") {
            const p = where(data.item);
            toss.push({ x: p.x, y: p.y, k: data.item.k, to: data.slot, born: clock });
            snd("flip");
            confetti(p.x, p.y, 7, false);
            if (data.full) note("\u9F50\u4E86\uFF01\u6309\u4F4F\u5077\u5403", 780);
            else msgEnd = 0;
          } else if (kind === "mix") {
            shakeTime = clock;
            snd("flip");
            note("\u7FFB\u4E2A\u5E95\u671D\u5929\uFF01", 500);
          } else if (kind === "alert") {
            snd("alert");
            api.buzz("light");
          } else if (kind === "need") {
            note("\u5148\u627E" + names[data.k], 830);
            snd("flip");
          } else if (kind === "dodge") {
            note("\u5634\u95ED\u4E0A\u4E86\u3002", 630);
          } else if (kind === "bite") {
            snd("bite");
            scoreTime = beatMark = clock;
            confetti(195, worldH * 0.82, 17, false);
            api.buzz("light");
            note(foodCaption[data.k] + " +10", 360);
          } else if (kind === "combo") {
            snd("win");
            flash = clock;
            confetti(195, worldH * 0.56, 46, true);
            note(data.n > 1 ? "\u8FDE\u5403 \xD7" + data.n + "  \u52A0 " + data.bonus + " \u5206" : "\u4E00\u4EFD\u4E0B\u809A\uFF01 +" + data.bonus, 1060);
          } else if (kind === "catch") {
            mouse = null;
            downKey = "";
            snd("caught");
            api.buzz("heavy");
          } else if (kind === "reprieve") {
            note("\u8FD9\u56DE\u5C31\u5F53\u6CA1\u770B\u89C1\u3002", 900);
          } else if (kind === "end") {
            mode = "end";
            mouse = null;
            downKey = "";
            previous = best;
            best = Math.max(best, round.score);
            api.set("best", best);
            music2();
            msgEnd = 0;
            if (round.end === "bell") {
              snd("win");
              confetti(195, worldH * 0.43, 64, true);
            }
          }
        }
        function rect(x, y, w, h, r, fill, stroke, line2) {
          r = Math.max(0, Math.min(r, h / 2, w / 2));
          c.beginPath();
          c.moveTo(x + r, y);
          c.lineTo(x + w - r, y);
          c.quadraticCurveTo(x + w, y, x + w, y + r);
          c.lineTo(x + w, y + h - r);
          c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          c.lineTo(x + r, y + h);
          c.quadraticCurveTo(x, y + h, x, y + h - r);
          c.lineTo(x, y + r);
          c.quadraticCurveTo(x, y, x + r, y);
          c.closePath();
          if (fill) {
            c.fillStyle = fill;
            c.fill();
          }
          if (stroke) {
            c.strokeStyle = stroke;
            c.lineWidth = line2 || 2;
            c.stroke();
          }
        }
        function line(pts, color, w, closed, fill) {
          c.beginPath();
          c.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
          if (closed) c.closePath();
          if (fill) {
            c.fillStyle = fill;
            c.fill();
          }
          if (color) {
            c.strokeStyle = color;
            c.lineWidth = w;
            c.stroke();
          }
        }
        function oval(x, y, w, h, col, stroke, l) {
          c.save();
          c.translate(x, y);
          c.scale(w, h);
          c.beginPath();
          c.arc(0, 0, 1, 0, Math.PI * 2);
          c.fillStyle = col;
          c.fill();
          if (stroke) {
            c.lineWidth = (l || 1) / w;
            c.strokeStyle = stroke;
            c.stroke();
          }
          c.restore();
        }
        function label(s, x, y, size2, color, max, edge, w, weight) {
          c.font = (weight || "bold") + " " + size2 + "px sans-serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          const k = max && c.measureText(String(s)).width > max ? max / c.measureText(String(s)).width : 1;
          c.save();
          c.translate(x, y);
          if (k !== 1) c.scale(k, 1);
          if (edge) {
            c.lineWidth = w || 4;
            c.strokeStyle = edge;
            c.strokeText(String(s), 0, 0);
          }
          c.fillStyle = color;
          c.fillText(String(s), 0, 0);
          c.restore();
        }
        function badge(x, y, n, a) {
          c.save();
          c.translate(x, y);
          c.rotate(a || 0);
          const v = [];
          for (let i = 0; i < 10; i++) {
            let dir = (2 * i / 10 - 0.5) * Math.PI, r = n * (i % 2 ? 0.46 : 1);
            v.push(Math.cos(dir) * r, Math.sin(dir) * r);
          }
          line(v, ink, 2, true, yellow);
          c.restore();
        }
        function target(id, x, y, w, h) {
          buttons.push({ id, x, y, w, h });
        }
        function pill(id, x, y, w, h, labelText, bg, fs) {
          const dy = downKey === id ? 3 : 0, fx = x - w / 2, fy = y - h / 2 + dy;
          rect(fx, fy + 5 - dy, w, h, Math.min(19, h * 0.38), ink, ink, 3);
          rect(fx, fy + 2 - dy / 2, w, h, Math.min(19, h * 0.38), bg === red ? "#b3241c" : bg === yellow ? "#d88714" : "#d2b68a", ink, 2);
          rect(fx, fy - 2, w, h - 1, Math.min(19, h * 0.38), bg, ink, 2.8);
          line([fx + 17, fy + 2, fx + w - 17, fy + 2], "rgba(255,255,255,.53)", 2.7);
          if (labelText) label(labelText, x, y + dy - 1, fs || 17, bg === red ? white : ink, w - 18, bg === red ? "#d62c1f" : null, 1.4, "900");
          target(id, fx, fy - 4, w, h + 12);
        }
        function iconButton(id, x, y) {
          const fx = id === "audio" && soundMode === "fx";
          rect(x - 19, y - 16, 38, 38, 13, ink, ink, 2);
          rect(x - 19, y - 19, 38, 38, 13, fx ? yellow : cream, ink, 2.4);
          if (fx) label("\u97F3\u6548", x, y + 1, 14, ink, 31);
          else if (id === "audio") {
            line([x - 12, y - 4, x - 8, y - 4, x - 3, y - 9, x - 3, y + 9, x - 8, y + 4, x - 12, y + 4], ink, 1.5, true, ink);
            if (soundMode === "all") for (const r of [6, 10]) {
              c.beginPath();
              c.arc(x - 1, y, r, -0.87, 0.87);
              c.strokeStyle = ink;
              c.lineWidth = 2.3;
              c.stroke();
            }
            else {
              line([x + 2, y - 4, x + 10, y + 4], ink, 2.4);
              line([x + 10, y - 4, x + 2, y + 4], ink, 2.4);
            }
          } else if (id === "pause") {
            for (const s of [-1, 1]) rect(x + 4.5 * s - 2.3, y - 8.5, 4.6, 17, 1.8, ink);
          } else if (id === "close") {
            line([x - 6, y - 6, x + 6, y + 6], ink, 3);
            line([x + 6, y - 6, x - 6, y + 6], ink, 3);
          } else label("?", x, y + 0.8, 23, ink);
          target(id, x - 23, y - 23, 46, 46);
        }
        function food(k, x, y, n, a, shadow, alpha) {
          if (!loaded["f" + k]) return;
          c.save();
          c.translate(x, y);
          c.rotate(a || 0);
          if (alpha !== void 0) c.globalAlpha = alpha;
          if (shadow) oval(1, n * 0.299, n * 0.4, n * 0.135, "rgba(91,40,16,.18)");
          c.drawImage(imgs["f" + k], -n / 2, -n / 2, n, n);
          c.restore();
        }
        function cat(clip, i, x, y, h) {
          if (!loaded[clip]) return;
          const img = imgs[clip], w = img.width / 4, hh = img.height / { idle: 6, teach: 5, turn: 3, caught: 3 }[clip];
          c.drawImage(img, i % 4 * w, Math.floor(i / 4) * hh, w, hh, x - h * 7 / 16, y, h * 7 / 8, h);
        }
        function talk(s, x, y, w, slant, hot) {
          c.save();
          c.translate(x, y);
          c.rotate(slant);
          const bg = hot ? "#ffde34" : cream;
          rect(-w / 2, -18, w, 40, 16, ink, ink, 2);
          rect(-w / 2, -21, w, 40, 16, bg, ink, 2.3);
          const direction = x < 190 ? 1 : -1;
          line([direction * (w * 0.22), 18, direction * (w * 0.45), 29, direction * (w * 0.36), 13], ink, 2.4, false, bg);
          line([direction * w * 0.21, 17, direction * w * 0.37, 17], bg, 4);
          label(s, 0, -1, 16, ink, w - 15);
          c.restore();
        }
        function title(y) {
          const letters = "\u4E0A\u8BFE\u5077\u5403\u96F6\u98DF", angles = [-0.14, -0.06, -0.04, 0.08, -0.06, 0.12];
          for (const pass of [0, 1, 2]) for (let i = 0; i < letters.length; i++) {
            let x = 48 + i * 58.8, yy = y + [8, 1, -4, -6, -4, 1][i] + (pass === 0 ? 6 : 0);
            c.save();
            c.translate(x, yy);
            c.rotate(angles[i]);
            const shade = pass === 0 ? ink : pass === 1 ? "#f69022" : i < 2 ? cream : "#ffe446";
            label(letters[i], 0, 0, 59, shade, 60, pass < 2 ? ink : shade, pass === 2 ? 1.8 : 9, "900");
            c.restore();
          }
        }
        function wall(h) {
          const x = -X / S, y = -Y / S, full = H / S, ww = W / S;
          if (loaded.room) {
            if (ww > 510 && loaded.wide) c.drawImage(imgs.wide, x, y, ww, full * 0.99);
            else c.drawImage(imgs.room, x, y, ww, full * 0.893);
          } else rect(x, y, ww, full, 0, green);
        }
        function table(y, h) {
          const x = -X / S, w = W / S, end = h + Y / S + 40;
          rect(x, y - 5, w, end - y + 8, 0, "#7b361b", ink, 3);
          rect(x, y - 3, w, end - y + 3, 0, "#ffc36a");
          rect(x, y + 3, w, end - y - 3, 0, "#eaa150");
          for (let i = 0; i < 8; i++) {
            const tx = 195 + (i - 3.5) * 84;
            line([tx, y + 5, tx + (tx - 195) * 0.5, end], "rgba(134,62,20,.35)", 1.4);
            line([tx + 3, y + 5, tx + 3 + (tx - 195) * 0.5, end], "rgba(255,231,126,.6)", 1.2);
          }
          const left = -Math.max(0, (w - 390) / 2), s = 20;
          c.save();
          rect(left, y + 15, w, end - y, 0, "#fff2d7");
          c.clip();
          for (let i = left; i < left + w; i += s * 2) rect(i, y + 15, s, end - y, 0, "rgba(242,62,44,.31)");
          for (let j = y + 15; j < end; j += s * 2) rect(left, j, w, s, 0, "rgba(245,44,31,.32)");
          c.restore();
        }
        function tray(y, h) {
          rect(12, y + 6, 366, h, 37, "#4a261d", ink, 2.5);
          rect(12, y, 366, h, 37, "#51bfb7", ink, 3);
          rect(16, y + 2, 358, h - 9, 34, "#a5efe3");
          rect(20, y + 7, 350, h - 15, 31, "#39847e", ink, 2.1);
          rect(23, y + 12, 344, h - 24, 28, "#fff0bb");
          rect(24, y + 18, 342, h - 32, 25, "#fff9e1");
          for (let i = 0; i < 14; i++) {
            let x = 40 + i * 87 % 294, b = y + 24 + i * 49 % (h - 50);
            oval(x, b, 2.2, 1.3, "#e8ba76");
          }
        }
        function splash(h) {
          const ty = h * 0.535;
          const bob = Math.sin(clock / 325) * 2;
          cat("idle", Math.floor(clock / 62.5) % 24, 195, h * 0.223 + bob, h * 0.522);
          table(ty, h);
          tray(ty + 8, h * 0.185);
          let items = [[6, 52, 0.608, 94, -0.19], [4, 295, 0.561, 100, 0.29], [2, 107, 0.553, 115, -0.17], [0, 337, 0.623, 95, 0.1], [5, 211, 0.581, 84, -0.1], [1, 175, 0.626, 139, 0.06], [3, 260, 0.653, 105, 0.11], [7, 78, 0.668, 87, 0.24]];
          items.forEach(([k, x, y, n, r], i) => food(k, x, h * y + 2.5 * Math.sin(clock / 421 + i), Math.min(n, n * h / 755), r + 0.035 * Math.sin(clock / 490 + i), true));
          title(h * 0.149);
          badge(36, h * 0.223, 12, -0.3);
          badge(344, h * 0.217, 10, 0.22);
          const chat = ["\u8C01\u5403\u4E1C\u897F\u4E86\uFF1F", "\u6211\u95FB\u5230\u9E21\u817F\u4E86\u3002", "\u662F\u7F51\u8BFE\u7684\u5473\u9053\u3002", "\u4F60\u7ED9\u6211\u4E5F\u6765\u4E00\u53E3\u3002"];
          talk(chat[joke % 4], 80, h * 0.308, 121, -0.105, false);
          if (joke % 4 === 3) food(6, 209, h * 0.397, 77, 0.1 + Math.sin(clock / 120) * 0.16, true);
          target("talk", 16, h * 0.215, 354, ty - h * 0.215);
          iconButton("audio", 34, 30);
          iconButton("help", 356, 30);
          rect(100, 14, 190, 34, 17, cream, ink, 2.3);
          badge(119, 30, 10, -0.1);
          const top = visitor ? "\u540C\u684C\u7684\u7B2C " + visitor.stage + " \u8BFE" : classic ? rival !== null ? "\u540C\u684C\u62FF\u4E86 " + rival + " \u5206" : "\u540C\u684C\u7684 30 \u79D2\u6311\u6218" : school.pending ? "\u8BFE\u95F4\u9009\u5361\u65F6\u95F4\uFF01" : "\u7B2C " + school.level + " \u8BFE \xB7 " + lessonName(school.level);
          label(top, 202, 31, 14.5, ink, 152);
          if (school.pin >= 0 && !visitor && !classic) {
            const i = school.pin;
            art.sticker(i, 329, h * 0.324, 79, 0.1 + 0.045 * Math.sin(clock * 5e-3), school.badges[i] === 2);
            target("album", 285, h * 0.324 - 42, 89, 86);
          }
          if (!visitor && !classic) {
            const y = h * 0.447;
            c.save();
            c.translate(323, y);
            c.rotate(-0.085);
            rect(-52, -17, 104, 37, 12, ink, ink, 2);
            rect(-52, -20, 104, 36, 12, "#ff5942", ink, 2.5);
            badge(-37, -2, 9, 0.17);
            label("\u8DF3\u7EA7\u6311\u6218", 7, -2, 16, white, 73, ink, 2.6);
            c.restore();
            target("jump", 269, y - 23, 109, 47);
          }
          const first = school.level === 1 && !school.complete;
          const titleText = visitor ? "\u6311\u6218\u540C\u4E00\u684C\uFF01" : classic ? "\u63A5\u62DB\uFF01\u5077\u5403 30 \u79D2" : school.pending ? "\u6311\u88C5\u5907\uFF0C\u53BB\u7B2C " + (school.level + 1) + " \u8BFE" : first ? "\u5F00\u5403\uFF01\u6E05\u7A7A\u8BFE\u684C" : "\u7EE7\u7EED\u7B2C " + school.level + " \u8BFE";
          pill("start", 195, h * 0.784, 288, 56, titleText, red, 24);
          label(classic ? "\u7167\u83DC\u5355\u51D1\u4E09\u6837\uFF0C\u732B\u56DE\u5934\u5C31\u677E\u624B" : school.pending && !visitor ? "\u8BFE\u95F4\u5956\u52B1\u5DF2\u4FDD\u5B58\uFF0C\u70B9\u4E0A\u9762\u7EE7\u7EED" : "\u51D1\u4E09\u4E2A\u4E00\u6837\u7684\uFF0C\u732B\u56DE\u5934\u5C31\u677E\u624B", 195, h * 0.858, 16, ink, 356, cream, 4);
          if (visitor || classic) {
            pill("learn", 111, h * 0.937, 147, 39, "\u6211\u7684\u95EF\u5173", cream, 16);
            pill("share", 279, h * 0.937, 147, 39, "\u53EB\u540C\u684C\u6765", yellow, 16);
          } else {
            pill("album", 75, h * 0.937, 124, 39, "\u8D34\u7EB8\u518C " + school.count, cream, 15);
            pill("classic", 207, h * 0.937, 119, 39, "30 \u79D2\u6311\u6218", yellow, 16);
            pill(api.desk ? "desk" : "courseShare", 328, h * 0.937, 97, 39, api.desk ? "\u53BB\u81EA\u4E60" : "\u558A\u540C\u684C", cream, 15);
          }
        }
        function where(item) {
          const h = worldH, T = h * 0.462 + 11, span = h * 0.337 - 22, t = clamp((clock - shakeTime) / 365, 0, 1), u = 1 - Math.pow(1 - t, 3);
          let x = item.x, y = item.y, tilt = item.tilt;
          if (t < 1 && item.ox !== void 0) {
            x = item.ox + (x - item.ox) * u;
            y = item.oy + (y - item.oy) * u - 0.093 * Math.sin(t * Math.PI);
            tilt += 0.65 * Math.sin(t * Math.PI) * (item.id % 2 ? 1 : -1);
          }
          if (wrong === item.id && clock - wrongT < 260) x += Math.sin((clock - wrongT) * 0.092) * 5;
          return { x, y: T + span * y, tilt, n: Math.min(item.diameter, (round.round >= 2 ? span / 4 : span / 3) * 1.18) };
        }
        function teacherFrame() {
          const p = round.moment, dt = round.time - p.from, r = clamp(dt / (p.end - p.from), 0, 1);
          if (p.name === "watch") return ["idle", Math.floor(dt / 62.5) % 24];
          if (p.name === "warning" || p.name === "turn") return ["turn", Math.round((p.name === "turn" ? r : 1 - r) * 11)];
          if (p.bluff >= 0 && round.time >= p.bluff && round.time < p.bluff + 530) return ["turn", 11 - Math.round(5 * Math.sin(Math.PI * (round.time - p.bluff) / 530))];
          return ["teach", Math.floor(dt / 62.5) % 20];
        }
        function play2(h) {
          let p = round.moment.name, danger = p === "warning" || p === "watch", f = teacherFrame(), has = round.have.filter(Boolean).length;
          cat(f[0], f[1], 194, h * 0.085, h * 0.406);
          if (danger) {
            rect(-X / S, -Y / S, W / S, H / S, 0, p === "watch" ? "rgba(255,32,0,.17)" : "rgba(255,40,10,.08)");
            for (let j = 0; j < 2; j++) {
              let xx = j ? 303 : 87;
              line([xx, h * 0.206, xx + (j ? 18 : -18), h * 0.184], yellow, 6);
              line([xx, h * 0.225, xx + (j ? 25 : -25), h * 0.224], yellow, 5);
            }
          }
          iconButton("audio", 31, 30);
          iconButton("pause", 359, 30);
          const rem = Math.max(0, Math.ceil((3e4 - round.time) / 1e3));
          rect(62, 12, 118, 36, 15, cream, ink, 2.6);
          oval(82, 30, 10, 10, yellow, ink, 2);
          line([82, 24, 82, 30, 87, 31], ink, 1.8);
          label("\u4E0B\u8BFE " + rem + "s", 135, 31, 16, rem <= 5 ? "#cc291b" : ink, 73);
          rect(188, 12, 139, 36, 15, cream, ink, 2.6);
          badge(208, 30, 10, 0.1);
          label(round.score + " \u5206", 265, 31, clock - scoreTime < 150 ? 23 : 19, ink, 86);
          const left = 3e4 - round.time;
          rect(65, 55, 260, 7, 4, "#172c32", ink, 1.6);
          rect(66, 56, 258 * left / 3e4, 5, 3, left < 5e3 ? red : yellow);
          const tip = danger ? p === "warning" ? round.held ? "\u5FEB\u677E\u624B\uFF01" : "\u522B\u51FA\u58F0\uFF01" : "\u6211\u770B\u7740\u5462\u3002" : f[0] === "turn" ? "\u55EF\uFF1F" : round.ready ? "\u6709\u70B9\u9999\u554A\u3002" : round.meals ? "\u8FD9\u9898\u9001\u5206\u3002" : "\u770B\u9ED1\u677F\uFF01";
          talk(tip, 73, h * 0.177, 104, -0.08, danger);
          rect(291, h * 0.151, 85, 54, 13, "#083b2f", cream, 1.4);
          label("\u8FD8\u80FD\u88AB\u6293", 333, h * 0.151 + 14, 12, cream, 75);
          for (let j = 0; j < 2; j++) {
            const x = 318 + 30 * j, y = h * 0.151 + 35;
            c.save();
            c.translate(x, y);
            c.scale(0.96, 0.94);
            c.beginPath();
            c.moveTo(0, 10);
            c.bezierCurveTo(-23, -4, -7, -16, 0, -6);
            c.bezierCurveTo(7, -16, 23, -4, 0, 10);
            c.fillStyle = j < 2 - round.strikes ? "#ff584d" : "#456659";
            c.fill();
            c.strokeStyle = "#fffbd5";
            c.lineWidth = 1.3;
            c.stroke();
            c.restore();
          }
          const desk = h * 0.397;
          table(desk, h);
          rect(14, h * 0.341 + 4, 362, h * 0.109, 20, ink, ink, 2);
          rect(14, h * 0.341, 362, h * 0.109, 20, "#fff2c5", ink, 3);
          label(round.round === 0 ? "\u5148\u627E\u9F50" : "\u7B2C " + (round.round + 1) + " \u4EFD", 57, h * 0.38, 16, ink, 71);
          label(round.ready ? "\u5F00\u5403\uFF01" : has + " / 3", 57, h * 0.414, 16, "#b63121", 74);
          for (let i = 0; i < 3; i++) {
            const x = 124 + i * 57, y = h * 0.395, r = round.have[i], eaten = (i + 1) * 400 <= round.mouth;
            rect(x - 25, y - 26, 50, 52, 14, eaten ? "#faeacb" : r ? "#a3ef9c" : "#fffdf4", r ? "#187644" : "#dfba72", r ? 2.6 : 1.6);
            if (eaten) label("\u2713", x, y + 1, 30, "#258f49");
            else {
              food(round.order[i], x, y, r ? 45 : 41, -0.05, false, r ? 1 : 0.92);
              if (r) {
                oval(x + 18, y + 17, 9, 9, "#12804e", cream, 1.5);
                label("\u2713", x + 18, y + 17, 13, white);
              }
            }
          }
          pill("shuffle", 319, h * 0.395, 80, 42, round.time < round.nextShuffle ? "\u7FFB\u7740\u5462" : "\u7FFB\u4E00\u7FFB", yellow, 15);
          tray(h * 0.462, h * 0.337);
          const hint = !round.ready && round.time - round.since > 3e3;
          for (const item of round.food) {
            if (item.gone) continue;
            const n = where(item);
            if (hint && item.k === round.needed[0]) oval(n.x, n.y, n.n * 0.49, n.n * 0.49, "#ffe64290", "#ff932e", 2 + beat());
            food(item.k, n.x, n.y, n.n, n.tilt, true);
          }
          for (const q of toss) {
            const t = clamp((clock - q.born) / 230, 0, 1);
            food(q.k, q.x + (124 + q.to * 57 - q.x) * t, q.y + (h * 0.395 - q.y) * t - 63 * Math.sin(t * Math.PI), 67 - 27 * t, t * 2, false);
          }
          const buttonY = h * 0.884;
          let caption = round.eating ? "\u56BC\u56BC\u56BC\uFF01" : round.ready ? "\u6309\u4F4F\u5077\u5403" : "\u8FD8\u5DEE " + (3 - has) + " \u6837";
          if (danger) caption = p === "watch" ? "\u522B\u5403\uFF01" : round.held ? "\u5FEB\u677E\u624B\uFF01" : "\u732B\u56DE\u5934\u4E86\uFF01";
          pill("eat", 195, buttonY, 294, 55, caption, danger ? red : round.ready ? yellow : cream, 23);
          for (let i = 0; i < 3; i++) {
            let x = 83 + i * 17;
            oval(x, buttonY - 1, 6.3, 6.3, i < Math.floor(round.mouth / 400) ? "#08765c" : "#fff0b2", ink, 1.4);
          }
          if (round.ready) {
            rect(84, buttonY + 15, 222, 5, 3, "#aa690e");
            rect(84, buttonY + 15, 222 * round.mouth / 1200, 5, 3, "#15825b");
          }
          let help = danger ? "\u53EA\u627E\u96F6\u98DF\uFF0C\u5148\u522B\u5403" : round.ready ? "\u6309\u4F4F\u5403\u4E09\u53E3\uFF0C\u56DE\u5934\u9A6C\u4E0A\u677E\u624B" : round.round === 0 ? "\u70B9\u4E09\u4EFD" + names[round.order[0]] + "\uFF0C\u518D\u6309\u4F4F\u5077\u5403" : "\u7167\u5355\u70B9\u96F6\u98DF\uFF0C\u5DE6\u53F3\u5212\u80FD\u7FFB\u5806";
          label(help, 195, h * 0.956, 16, ink, 360, cream, 4);
          if (msgEnd > clock && !danger) label(message, 195, h * 0.812, 19, white, 330, ink, 5);
          if (clock - flash < 720 && round.streak >= 2) label(round.streak + " \u8FDE\u5403\uFF01", 195, h * 0.284, 31, yellow, 309, ink, 6);
          if (round.frozen) capture(h);
        }
        function capture(h) {
          const cx = 195, cy = h * 0.46, age = 1340 - round.frozen;
          rect(-X / S, -Y / S, W / S, H / S, 0, "#ff5b2e");
          for (let i = 0; i < 18; i++) {
            let a = i * Math.PI / 9 + 4e-4 * age;
            line([cx, cy, cx + 1300 * Math.cos(a), cy + 1300 * Math.sin(a), cx + 1300 * Math.cos(a + 0.14), cy + 1300 * Math.sin(a + 0.14)], null, null, true, "#ffcc45");
          }
          const ht = 390 * 8 / 7;
          cat("caught", Math.min(11, Math.floor(age / 43)), 195, h * 0.2, ht);
          label(round.strikes === 1 ? "\u6293\u5230\u4E00\u6B21\uFF01" : "\u53C8\u662F\u4F60\uFF01", 195, h * 0.136, 41, white, 345, ink, 8, "900");
          rect(-X / S, h * 0.2 + ht - 1, W / S, h, 0, ink);
          label(age < 470 ? "\u5403\u4EC0\u4E48\u5462\uFF1F" : round.strikes === 1 ? "\u5206\u6211\u4E00\u53E3\uFF01" : "\u4E0B\u8BFE\u6765\u6211\u732B\u7A9D\uFF01", 195, h * 0.2 + ht - 10, 39, yellow, 365, ink, 8, "900");
          label(round.strikes === 1 ? "\u653E\u4F60\u4E00\u6B21\uFF0C\u518D\u88AB\u6293\u5C31\u4E0B\u8BFE" : "\u96F6\u98DF\u548C\u5634\uFF0C\u4F5C\u6848\u5DE5\u5177\u9F50\u5168\u3002", 195, h * 0.2 + ht + 54, 16, cream, 354);
        }
        function summary(h) {
          const caught = round.end === "caught";
          cat(caught ? "caught" : "idle", caught ? 4 : Math.floor(clock / 62.5) % 24, 195, h * 0.118, h * 0.497);
          table(h * 0.475, h);
          label(caught ? "\u4E0B\u8BFE\uFF0C\u6765\u6211\u732B\u7A9D\uFF01" : "\u94C3\u54CD\u4E86\uFF0C\u5634\u8FD8\u6CA1\u505C\uFF01", 195, h * 0.088, 31, yellow, 358, ink, 6, "900");
          talk(caught ? "\u888B\u5B50\u5F52\u6211\u3002" : "\u4E0B\u8282\u8FD8\u5E26\u5417\uFF1F", 75, h * 0.292, 112, -0.11, false);
          let sy = h * 0.463;
          c.save();
          c.translate(195, sy);
          c.rotate(-0.028);
          rect(-164, -6, 328, h * 0.23, 19, ink, ink, 3);
          rect(-164, -10, 328, h * 0.23, 19, cream, ink, 3);
          for (let i = 0; i < 5; i++) line([-155, 16 + i * 29, 155, 16 + i * 29], "#c2e4ef", 1);
          line([-139, -8, -139, h * 0.23 - 13], "#f58577", 1);
          label(previous < round.score ? "\u4E2A\u4EBA\u65B0\u7EAA\u5F55\uFF01" : "\u672C\u8282\u5077\u5403\u6210\u7EE9", 0, 15, 17, ink, 285);
          label(round.score + " \u5206", 0, h * 0.092, 46, "#e83c2f", 277, cream, 5, "900");
          label("\u5403\u6389 " + round.bites + " \u53E3   \xB7   \u5B8C\u6210 " + round.meals + " \u5355   \xB7   \u88AB\u6293 " + round.strikes + " \u6B21", 0, h * 0.15, 15, ink, 284);
          label(rival === null ? "\u6700\u9AD8\u7EAA\u5F55 " + best + " \u5206" : round.score === rival ? "\u548C\u540C\u684C\u6253\u5E73\u4E86" : round.score > rival ? "\u6BD4\u540C\u684C\u591A " + (round.score - rival) + " \u5206" : "\u8FD8\u5DEE " + (rival - round.score) + " \u5206\u8FFD\u5E73\u540C\u684C", 0, h * 0.19, 14, green, 277);
          c.restore();
          pill("again", 195, h * 0.756, 291, 50, "\u518D\u5077\u5403\u4E00\u6B21", red, 22);
          pill("share", 195, h * 0.855, 291, 45, "\u53EB\u540C\u684C\u6765\u6BD4\u4E00\u5C40", yellow, 18);
          pill("home", 195, h * 0.946, 145, 35, "\u56DE\u5230\u6559\u5BA4", cream, 16);
        }
        function overlay(h) {
          rect(-X / S, -Y / S, W / S, H / S, 0, "rgba(9,23,29,.65)");
          const y = h / 2 - 194;
          rect(22, y + 7, 346, 388, 29, ink, ink, 3);
          rect(22, y, 346, 388, 29, cream, ink, 3);
          iconButton("close", 329, y + 33);
          label(paused ? "\u5148\u85CF\u597D\uFF0C\u4F11\u606F\u4E00\u4E0B" : "\u5077\u5403\u4E09\u4EF6\u4E8B", 183, y + 45, 24, ink, 251);
          if (paused) {
            cat("idle", Math.floor(clock / 62.5) % 24, 195, y + 70, 163);
            pill("resume", 195, y + 273, 269, 47, "\u7EE7\u7EED\u5077\u5403", red, 19);
            pill("home", 195, y + 339, 269, 43, "\u7ED3\u675F\u8FD9\u5C40\uFF0C\u56DE\u6559\u5BA4", cream, 16);
          } else {
            const rules = [["\u7167\u7740\u70B9\u5355\u627E\u4E09\u6837", "\u70B9\u76D8\u91CC\u7684\u96F6\u98DF\uFF0C\u5DE6\u53F3\u5212\u53EF\u4EE5\u7FFB\u5806\u3002"], ["\u51D1\u9F50\u5C31\u6309\u4F4F\u5077\u5403", "\u6BCF\u53E3 10 \u5206\uFF0C\u8FDE\u7EED\u5403\u5B8C\u6709\u52A0\u5206\u3002"], ["\u732B\u56DE\u5934\uFF0C\u7ACB\u523B\u677E\u624B", "\u76EF\u7740\u4F60\u65F6\u80FD\u627E\u4E0D\u80FD\u5403\uFF0C\u88AB\u6293\u4E24\u6B21\u4E0B\u8BFE\u3002"]];
            for (let i = 0; i < 3; i++) {
              const y0 = y + 101 + i * 73;
              food([1, 3, 6][i], 62, y0 + 3, 46, 0.08, true);
              label(rules[i][0], 205, y0 - 9, 18, ink, 226);
              label(rules[i][1], 206, y0 + 16, 14, "#594134", 245);
            }
            pill("start", 195, y + 334, 266, 45, "\u77E5\u9053\u4E86\uFF0C\u5F00\u5403\uFF01", red, 19);
          }
        }
        function draw() {
          c.setTransform(dpr * S, 0, 0, dpr * S, dpr * X, dpr * Y);
          c.lineCap = "round";
          c.lineJoin = "round";
          buttons = [];
          const h = worldH;
          wall(h);
          if (mode === "loading") {
            const failedCount = Object.keys(failed).length;
            label("\u4E0A\u8BFE\u5077\u5403\u96F6\u98DF", 195, h * 0.4, 35, yellow, 350, ink, 7);
            if (failedCount) pill("retry", 195, h * 0.57, 253, 46, "\u96F6\u98DF\u6389\u4E86\uFF0C\u91CD\u65B0\u6361", yellow, 17);
            else {
              label("\u6B63\u5728\u5F80\u8BFE\u684C\u91CC\u585E\u96F6\u98DF\u2026", 195, h * 0.51, 18, cream, 350, ink, 3);
              rect(69, h * 0.558, 252, 16, 8, ink);
              rect(73, h * 0.558 + 4, 244 * sprites.filter((k) => loaded[k]).length / sprites.length, 8, 4, yellow);
            }
            return;
          }
          if (mode === "game") {
            if (isCourse()) {
              art.board(courseState());
              if (round.frozen) capture(h);
            } else play2(h);
          } else if (mode === "result") art.result(courseState());
          else if (mode === "album") art.album(courseState());
          else if (mode === "draft") art.draft(courseState());
          else if (mode === "jump") art.jump(courseState());
          else if (mode === "end") summary(h);
          else splash(h);
          for (const a of burst) {
            const u = (clock - a.born) / 16;
            c.save();
            c.translate(a.x + a.vx * u, a.y + a.vy * u + 0.1 * u * u);
            c.rotate(a.rot + u * 0.12);
            c.globalAlpha = Math.min(1, (a.life - u * 16) / 140);
            rect(-a.size * 0.55, -a.size * 0.5, a.size * 1.2, a.size, 1, a.c);
            c.restore();
          }
          if (soundTipUntil > clock && (mode === "home" || mode === "game" && !paused && !round.frozen)) {
            const text = soundLabels[soundMode], w = text.length * 14 + 24, y = mode === "game" && !isCourse() ? 79 : 71;
            c.save();
            c.globalAlpha = Math.min(1, (soundTipUntil - clock) / 180);
            rect(12, y - 13, w, 26, 12, ink, cream, 1.5);
            label(text, 12 + w / 2, y + 1, 14, cream, w - 12);
            c.restore();
          }
          if (mode === "help" || paused) {
            buttons = [];
            if (pack || mode === "help" && !classic) art.guide(courseState());
            else overlay(h);
          }
        }
        function step(n) {
          const diff = Math.max(0, Math.floor(n) - Math.floor(last));
          last = n;
          if (sleeping) return;
          if (diff > 1e3 && mode === "game" && !paused) {
            pause();
            return;
          }
          clock += diff;
          if (round && mode === "game" && !paused) round.advance(diff);
          burst = burst.filter((a) => clock - a.born < a.life);
          toss = toss.filter((a) => clock - a.born < 230);
        }
        function render() {
          if (destroyed) return;
          if (!sleeping) {
            step(api.now());
            draw();
          }
          loop = api.frame(render);
        }
        function loc(x, y) {
          return { x: (x - X) / S, y: (y - Y) / S };
        }
        function hit(p) {
          for (let i = buttons.length - 1; i >= 0; i--) {
            const b = buttons[i];
            if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.id;
          }
          return "";
        }
        function activate(id) {
          if (extra(id)) return;
          switch (id) {
            case "audio":
              cycleSound();
              break;
            case "start":
              start();
              break;
            case "again":
              newGame();
              break;
            case "pause":
              pause();
              break;
            case "resume":
              resume();
              break;
            case "share":
              api.share(sharing());
              break;
            case "desk":
              if (api.desk) api.desk();
              break;
            case "help":
              mode = "help";
              snd("flip");
              break;
            case "talk":
              joke++;
              snd(joke % 4 === 3 ? "bite" : "flip");
              break;
            case "retry":
              Object.keys(failed).forEach(load);
              break;
            case "shuffle":
              if (round.ready) note("\u9F50\u4E86\uFF0C\u5F00\u5403\u5427\uFF01", 700);
              else round.shuffle();
              break;
          }
        }
        function down(x, y, id) {
          if (mouse !== null || sleeping) return;
          api.unlock();
          step(api.now());
          if (mode === "game" && round.frozen || mode === "result" && clock - at < 275) return;
          const p = loc(x, y);
          mouse = { id, x: p.x, y: p.y, since: clock };
          downKey = hit(p);
          if (mode !== "game" || paused) return;
          if (downKey === "eat") round.down();
          else if (!isCourse() && !downKey && p.x > 10 && p.x < 380 && p.y > worldH * 0.46 && p.y < worldH * 0.804) downKey = "plate";
        }
        function release(x, y, id, cancel) {
          if (!mouse || mouse.id !== id) return;
          const origin = mouse, b = downKey;
          step(api.now());
          mouse = null;
          downKey = "";
          if (b === "eat") {
            if (round) round.up();
            return;
          }
          if (b.startsWith("piece") && clock - origin.since >= 320) {
            draw();
            return;
          }
          if (cancel || sleeping || mode === "game" && round.frozen || mode === "result" && clock - at < 275) return;
          const p = loc(x, y), dist = Math.hypot(origin.x - p.x, origin.y - p.y);
          if (b === "plate" && !paused && mode === "game") {
            if (dist > 37) {
              round.shuffle();
              return;
            }
            let closest = null, bestD = 1.02;
            for (let i = round.food.length - 1; i >= 0; i--) {
              const item = round.food[i];
              if (item.gone) continue;
              const f = where(item);
              let d = Math.hypot(origin.x - f.x, origin.y - f.y) / (f.n * 0.53);
              if (d < bestD) {
                closest = item;
                bestD = d;
              }
            }
            if (closest && !round.ready) round.choose(closest);
            else if (round.ready) note("\u51D1\u9F50\u4E86\uFF0C\u6309\u4E0B\u65B9\u5077\u5403\uFF01", 900);
          } else if (b && b === hit(p) && dist < 28) activate(b);
          draw();
        }
        function resize() {
          if (round) round.up();
          mouse = null;
          downKey = "";
          setSize();
          draw();
        }
        function quit() {
          destroyed = true;
          api.cancel(loop);
          api.music(false);
          api.silence();
        }
        function key(k, on) {
          if (k === " " && mode === "game" && !paused) {
            if (on) down(X + 195 * S, Y + worldH * 0.884 * S, -23);
            else release(X + 195 * S, Y + worldH * 0.884 * S, -23);
            return;
          }
          if (!on) return;
          if (k === "Enter" && (mode === "end" || mode === "home" || mode === "help")) {
            api.unlock();
            start();
          }
          if (k === "Escape" && mode === "game") {
            if (paused) resume();
            else pause();
          }
          if (k === "r" && mode === "game" && !paused) {
            if (isCourse()) activate("undo");
            else round.shuffle();
          }
        }
        setSize();
        sprites.forEach(load);
        if (api.wide) {
          const im = api.image();
          imgs.wide = im;
          im.onload = () => {
            loaded.wide = true;
          };
          im.src = api.path + "assets/wide.jpg";
        }
        render();
        return { down, release, resize, hide, show, quit, sharing, key, inspect: () => ({ mode, round, paused, buttons, worldH, X, Y, S, muted: soundMode === "off", soundMode, school, visitor, practice }) };
      }
      module.exports = init;
    }
  });

  // browse.js
  var play = require_play();
  var element = (s) => document.querySelector(s);
  var canvas = element("canvas");
  var vol = { bgm: 0.36, flip: 0.56, bite: 0.8, win: 0.68, alert: 0.75, caught: 0.76 };
  var tracks = {};
  var buf = {};
  var make = (n) => {
    let a = new Audio("assets/" + n + ".mp3?v=4");
    a.preload = "auto";
    a.volume = vol[n];
    a.setAttribute("playsinline", "");
    a.loop = n === "bgm";
    tracks[n] = a;
    return a;
  };
  var ctx;
  var started = false;
  var active = false;
  var liveSound = /* @__PURE__ */ new Set();
  Object.keys(vol).forEach(make);
  function unlock() {
    if (!started) {
      started = true;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        try {
          const a = tracks.bgm;
          if (ctx.createMediaElementSource && (location.protocol !== "file:" || a.src.startsWith("data:"))) {
            const g = ctx.createGain();
            g.gain.value = vol.bgm;
            g.connect(ctx.destination);
            ctx.createMediaElementSource(a).connect(g);
            a.volume = 1;
          }
        } catch (e) {
        }
        for (const k in tracks) if (k !== "bgm") fetch(tracks[k].src).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b, (buffer) => buf[k] = buffer)).catch(() => {
        });
      } catch (e) {
      }
    }
    if (ctx && (ctx.state === "suspended" || ctx.state === "interrupted")) ctx.resume().catch(() => {
    });
  }
  function sound(k) {
    if (buf[k] && ctx && ctx.state === "running") {
      let src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf[k];
      g.gain.value = vol[k];
      src.connect(g);
      g.connect(ctx.destination);
      liveSound.add(src);
      src.onended = () => liveSound.delete(src);
      src.start();
      return;
    }
    const a = tracks[k];
    a.currentTime = 0;
    a.play().catch(() => {
    });
  }
  function silence() {
    liveSound.forEach((n) => {
      try {
        n.stop();
      } catch (e) {
      }
    });
    liveSound.clear();
    Object.keys(tracks).forEach((k) => {
      if (k !== "bgm") tracks[k].pause();
    });
  }
  function music(on) {
    active = !!on;
    const a = tracks.bgm;
    if (active) {
      a.play().catch(() => {
        if (active) canvas.addEventListener("pointerdown", () => {
          if (active) a.play().catch(() => {
          });
        }, { once: true });
      });
    } else a.pause();
  }
  function get(k) {
    try {
      return JSON.parse(localStorage.getItem("jd.snack." + k));
    } catch (e) {
      return null;
    }
  }
  function set(k, v) {
    try {
      localStorage.setItem("jd.snack." + k, JSON.stringify(v));
    } catch (e) {
    }
  }
  function size() {
    const css = getComputedStyle(document.documentElement);
    const top = parseFloat(css.getPropertyValue("--st")) || 0, bt = parseFloat(css.getPropertyValue("--sb")) || 0;
    return { width: canvas.clientWidth, height: canvas.clientHeight, top, bottom: bt, dpr: devicePixelRatio };
  }
  var panel = element("dialog");
  var pic = element("#photo");
  var addr = element("#url");
  var copy = element("#copy");
  var save = element("#save");
  async function share(m) {
    const link = location.protocol === "file:" ? new URL("https://mars-1010.github.io/judeng-study/snack/") : new URL(location.pathname, location.origin);
    if (m.lesson) {
      link.searchParams.set("desk", m.desk);
      link.searchParams.set("lesson", m.lesson);
      if (m.gear) link.searchParams.set("gear", m.gear);
    } else {
      link.searchParams.set("seed", m.seed);
      if (m.beat !== null) link.searchParams.set("beat", m.beat);
    }
    addr.value = link.href;
    copy.textContent = "\u590D\u5236\u94FE\u63A5";
    element("h2").textContent = m.lesson ? "\u53EB\u540C\u684C\u6765\u6E05\u76D8" : m.beat === null ? "\u53EB\u540C\u684C\u6765\u5077\u5403" : "\u6211\u7684\u5077\u5403\u6218\u7EE9";
    pic.hidden = true;
    save.hidden = true;
    element("dialog p").textContent = "\u957F\u6309\u56FE\u7247\u4FDD\u5B58\uFF0C\u53D1\u7ED9\u540C\u684C\u626B\u7801\u63A5\u62DB\u3002";
    if (typeof panel.showModal === "function") panel.showModal();
    else {
      panel.setAttribute("open", "");
      panel.classList.add("fallback");
    }
    try {
      let label2 = function(t, size2, color, y2) {
        g.font = "900 " + size2 + "px sans-serif";
        g.fillStyle = g.strokeStyle = color;
        g.lineWidth = 1.6;
        g.fillText(t, 45, y2, 480);
        g.strokeText(t, 45, y2, 480);
      };
      var label = label2;
      const im = new Image();
      im.src = "assets/share.jpg";
      if (im.decode) await im.decode();
      else await new Promise((resolve, reject) => {
        im.onload = resolve;
        im.onerror = reject;
      });
      const grid = window.challengeQR(link.href), c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 900;
      c.height = 1060;
      const rect = (x2, y2, w, h, color) => {
        g.fillStyle = color;
        g.fillRect(x2, y2, w, h);
      };
      rect(0, 0, 900, 1060, "#fff8e8");
      g.drawImage(im, 0, 0, 900, 720);
      for (let i = 0; i < 24; i++) {
        rect(0, 730 + i * 35, 900, 1.5, "#acd2ef77");
        rect(i * 40, 720, 1.5, 340, "#acd2ef77");
      }
      label2(m.lesson ? "\u7B2C " + m.lesson + " \u8BFE" : m.beat === null ? "\u732B\u4E00\u56DE\u5934" : "\u4E0A\u8BFE\u5077\u5403\u4E86", 54, "#241e2b", 816);
      label2(m.lesson ? "\u8FD9\u684C\u4F60\u6765\uFF01" : m.beat === null ? "\u9A6C\u4E0A\u677E\u624B\uFF01" : m.beat + " \u5206", 77, "#dc362d", 912);
      label2("\u957F\u6309\u626B\u7801\uFF0C\u540C\u4E00\u5C40\u4F60\u6765\u8BD5\u8BD5", 35, "#241e2b", 1001);
      const cell = Math.floor(320 / (grid.length + 8)), side = (grid.length + 8) * cell, x = 720 - Math.floor(side / 2), y = 890 - Math.floor(side / 2);
      rect(x, y, side, side, "#fff");
      grid.forEach((row, j) => row.forEach((v, i) => {
        if (v) rect(x + (i + 4) * cell, y + (j + 4) * cell, cell, cell, "#121221");
      }));
      pic.src = save.href = c.toDataURL();
      pic.hidden = save.hidden = false;
    } catch (e) {
      element("dialog p").textContent = "\u590D\u5236\u4E0B\u9762\u7684\u94FE\u63A5\uFF0C\u53EB\u540C\u684C\u6765\u8BD5\u8BD5\u3002";
    }
  }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(addr.value);
      copy.textContent = "\u590D\u5236\u597D\u4E86";
    } catch (e) {
      addr.focus();
      addr.select();
      addr.setSelectionRange(0, addr.value.length);
      copy.textContent = "\u957F\u6309\u590D\u5236";
    }
  };
  addr.onclick = () => {
    addr.select();
    addr.setSelectionRange(0, addr.value.length);
  };
  function closeShare() {
    if (typeof panel.close === "function") panel.close();
    else panel.removeAttribute("open");
  }
  element("#close").onclick = closeShare;
  panel.onclick = (e) => {
    if (e.target === panel) {
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) closeShare();
    }
  };
  var scene = play({ canvas, wide: true, image: () => new Image(), size, path: "", query: Object.fromEntries(new URLSearchParams(location.search)), now: () => performance.now(), frame: (f) => requestAnimationFrame(f), cancel: (i) => cancelAnimationFrame(i), get, set, unlock, music, sound, silence, share, buzz() {
  }, desk: () => {
    location.href = "../?study=1";
  } });
  if (window.PointerEvent) {
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (e2) {
      }
      scene.down(e.clientX, e.clientY, e.pointerId);
    });
    for (let n of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(n, (e) => scene.release(e.clientX, e.clientY, e.pointerId, n !== "pointerup"));
  } else {
    for (let n of ["touchstart", "touchcancel", "touchend"]) canvas.addEventListener(n, (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (n === "touchstart") scene.down(t.clientX, t.clientY, t.identifier);
        else scene.release(t.clientX, t.clientY, t.identifier, n === "touchcancel");
      }
    }, { passive: false });
  }
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("keydown", (e) => {
    if (!panel.open && !e.repeat && [" ", "Enter", "Escape", "r"].includes(e.key)) {
      e.preventDefault();
      scene.key(e.key, true);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!panel.open) scene.key(e.key, false);
  });
  window.addEventListener("resize", scene.resize);
  window.addEventListener("pagehide", scene.hide);
  window.addEventListener("pageshow", () => scene.show());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) scene.hide();
    else scene.show();
  });
  window.addEventListener("blur", scene.hide);
  window.addEventListener("focus", () => scene.show());
})();
