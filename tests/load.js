// Загружает ядро игры (src/js/00–39) в отдельную область, как в браузере, и отдаёт его имена.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const NAMES = ['RULES', 'TRIBES', 'TRIBE_IDS', 'KW', 'KW_IDS', 'CARD', 'CARD_LIST', 'POOL_IDS', 'HERO', 'HERO_LIST', 'EXTRA_DR', 'cardText', 'hasDr',
  'rngFrom', 'clone', 'runCombat', 'newGame', 'act', 'resolveRound', 'allReady', 'startRound', 'viewFor', 'finishGame', 'playerOf', 'aliveP',
  'mkMinion', 'upCost', 'rollCost', 'powerState', 'botTurn', 'botValue', 'botArrange', 'checkTriple', 'BOT_NAMES', 'BOT_LEVELS', 'makePairs', 'poolDraw',
  'SPELL', 'SPELL_LIST', 'buyCost', 'buysLeft', 'buyMax', 'discover', 'takeDisc', 'recruitCtx', 'poolReturn', 'rollShop', 'TERMS', 'GAME_V', 'gameOk', 'nextOpp', 'PERK', 'PERK_LIST', 'QUEST', 'QUEST_LIST', 'OMEN', 'OMEN_LIST', 'perkN', 'grantPerk', 'questEv', 'offerQuests', 'offerBoons', 'takeChoice', 'perkSide',
  'pkey', 'maxTier', 'upLock', 'nextTier', 'POOL7_IDS', 'TIDE_MAX', 'TIDE_START', 'hasMods', 'RELIC', 'RELIC_LIST', 'makeBotPool', 'pickOpponents', 'eloDelta', 'rateGame', 'leagueOf', 'abandonPlace', 'formSk', 'skLevel', 'LEAGUES', 'RATING_START', 'RATING_CALIB', 'BOT_STYLES',
  'omenOn', 'tribePerk', 'perkFx', 'fightStats', 'offerRelics', 'attachRelic', 'relicBonus', 'relicText', 'relLv', 'QUEST_MAX', 'QUEST_GOLD', 'OMEN2_ROUND', 'OMEN2_NO', 'tribeCount', 'castSpell', 'perkValue', 'questEase', 'relicValue', 'botChoose',
  'sellGold', 'ITEM', 'ITEM_LIST', 'ITEM_RAND', 'equipItem', 'tideMax', 'eqN', 'SMART_SK', 'SMART', 'SMART_BIAS', 'tribesOf', 'isTribe', 'cardIs', 'growUp', 'hurryAll', 'ripeAll', 'rollDice', 'luckSum', 'DICE_LUCK', 'spellTarget', 'playSpot',
  'isBig', 'isAmb', 'slotsOf', 'slotsN', 'hasRoom', 'AMB_MAX', 'THIRST_MAX', 'PLACE_LIST', 'PLACE_TURNS', 'placeOf', 'placeIdx', 'POW_UP', 'GROW_LIST', 'GROW_ROUND', 'growOpts', 'growText', 'offerGrow', 'pwN', 'pwsOf', 'activePower', 'powerOf', 'GUEST_LIST', 'GUEST', 'guestTurn', 'offerGuest', 'dealWhy', 'fightSide', 'bloodOf', 'MOD_KEYS', 'heroPools', 'HFX', 'HERO_USE', 'MOUNT', 'isBuild', 'isRider', 'canCarry', 'floorsOf', 'floorHp', 'raiseFloor', 'putRider', 'dropRider', 'pairsOn', 'STORM_NEED', 'STORM_HITS', 'voltOf', 'shopSpells', 'tribeShort', 'POW_SEC', 'farOff', 'KW_BODY',
  'mergeRating', 'mergeProgress', 'soloStrip', 'soloNamed', 'HIST_MAX', 'DONE_MAX',
  'dayKey', 'dailySeed', 'dailySetup', 'dailyGame', 'mergeDaily', 'dailyScore', 'dailyOk', 'DAILY_MAX'];
function load(extra, glob) {
  const dir = path.join(__dirname, '..', 'src', 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '4').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const ctx = vm.createContext(Object.assign({ console, crypto: require('crypto').webcrypto }, glob || {}));
  return vm.runInContext(code + '\n;({' + NAMES.concat(extra || []).join(',') + '})', ctx);
}
module.exports = { load };
