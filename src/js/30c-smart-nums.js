// Числа сильных ботов — подобраны партиями ботов (tools/tune.js), руками не менять. Что значит каждое — в 30b-smart.
const SMART = {
  stat: 0.24, statL: 0.036, atk: 0.337, taunt: 1.232, shield: 1.818, poison: 4.303, poisonL: 12.508, reborn: 1.184, wind: -2.236, gold: -4.681,
  tier: 0.756, tierL: 2.297, grow: 2.568, growL: 1.255, core: -5.115, three: 5.863, threeT: 4.406, pair: -0.005, pairL: 3.961, up1: 3.258, up2: 5.225,
  up3: 5.921, up4: 11.226, up5: 12.534, up6: 16.735, upGold: 1.351, upPow: 2.699, upLow: 4.449, upRest: 6.112, rolls: 4.704, rollsL: 5.722, need: 6.357,
  needL: -1.606, slot: 1.788, spell: -0.546, freeze: 14.357, freezeR: 17.53, sim: 1, fill: 1.839, err: 15,
};
// Поправки к ценности: существа и заклинания (по id), фракции ('t:'), каждое своё существо той же фракции ('f:')
const SMART_BIAS = {};
