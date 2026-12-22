// Загружает ядро игры (src/js/00–39) в отдельную область, как в браузере, и отдаёт его имена.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const NAMES = ['RULES', 'TRIBES', 'TRIBE_IDS', 'KW', 'KW_IDS', 'CARD', 'CARD_LIST', 'POOL_IDS', 'HERO', 'HERO_LIST', 'EXTRA_DR', 'cardText', 'hasDr',
  'rngFrom', 'clone', 'runCombat', 'newGame', 'act', 'resolveRound', 'allReady', 'startRound', 'viewFor', 'finishGame', 'playerOf', 'aliveP',
  'mkMinion', 'upCost', 'rollCost', 'powerState', 'botTurn', 'botValue', 'botArrange', 'checkTriple', 'BOT_NAMES', 'BOT_LEVELS', 'makePairs', 'poolDraw',
  'SPELL', 'SPELL_LIST', 'buyCost', 'buysLeft', 'buyMax', 'discover', 'takeDisc', 'recruitCtx', 'poolReturn', 'rollShop', 'TERMS', 'GAME_V', 'rules3', 'TRIBES', 'nextOpp', 'PERK', 'PERK_LIST', 'QUEST', 'QUEST_LIST', 'OMEN', 'OMEN_LIST', 'perkN', 'grantPerk', 'questEv', 'offerQuests', 'offerBoons', 'takeChoice', 'perkSide',
  'pkey', 'maxTier', 'upLock', 'nextTier', 'POOL7_IDS', 'tideAt', 'tideOf', 'tideFor', 'TIDE_MAX', 'v10', 'hasMods', 'RELIC', 'RELIC_LIST', 'makeBotPool', 'pickOpponents', 'eloDelta', 'rateGame', 'leagueOf', 'abandonPlace', 'formSk', 'skLevel', 'LEAGUES', 'RATING_START', 'RATING_CALIB', 'BOT_STYLES',
  'v11', 'omenOn', 'omenPool', 'tribePerk', 'perkFx', 'fightStats', 'offerRelics', 'attachRelic', 'relicBonus', 'relicText', 'relLv', 'QUEST_MAX', 'QUEST_GOLD', 'OMEN2_ROUND', 'OMEN2_NO', 'tribeCount', 'jadeOf', 'castSpell', 'perkValue', 'questEase', 'relicValue', 'botChoose',
  'v12', 'sellGold', 'inV', 'ITEM', 'ITEM_LIST', 'ITEM_RAND', 'equipItem', 'tideMax', 'eqN'];
function load(extra, glob) {
  const dir = path.join(__dirname, '..', 'src', 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '4').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const ctx = vm.createContext(Object.assign({ console, crypto: require('crypto').webcrypto }, glob || {}));
  return vm.runInContext(code + '\n;({' + NAMES.concat(extra || []).join(',') + '})', ctx);
}
module.exports = { load };
