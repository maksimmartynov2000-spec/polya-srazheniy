// Загружает ядро игры (src/js/00–39) в отдельную область, как в браузере, и отдаёт его имена.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const NAMES = ['RULES', 'TRIBES', 'TRIBE_IDS', 'KW', 'KW_IDS', 'CARD', 'CARD_LIST', 'POOL_IDS', 'HERO', 'HERO_LIST', 'EXTRA_DR', 'cardText', 'hasDr',
  'rngFrom', 'clone', 'runCombat', 'newGame', 'act', 'resolveRound', 'allReady', 'startRound', 'viewFor', 'finishGame', 'playerOf', 'aliveP',
  'mkMinion', 'upCost', 'rollCost', 'powerState', 'botTurn', 'botValue', 'botArrange', 'checkTriple', 'BOT_NAMES', 'BOT_LEVELS', 'makePairs', 'poolDraw',
  'SPELL', 'SPELL_LIST', 'buyCost', 'buysLeft', 'buyMax', 'discover', 'takeDisc', 'recruitCtx', 'runFx', 'poolReturn', 'rollShop', 'TERMS', 'GAME_V', 'gameOk', 'nextOpp', 'PERK', 'PERK_LIST', 'QUEST', 'QUEST_LIST', 'OMEN', 'OMEN_LIST', 'perkN', 'grantPerk', 'questEv', 'offerQuests', 'offerBoons', 'takeChoice', 'perkSide',
  'pkey', 'maxTier', 'upLock', 'nextTier', 'hasMods', 'RELIC', 'RELIC_LIST', 'makeBotPool', 'POOL_R', 'matchShift', 'pickOpponents', 'eloDelta', 'rateGame', 'leagueOf', 'abandonPlace', 'formSk', 'skLevel', 'LEAGUES', 'RATING_START', 'RATING_CALIB', 'BOT_STYLES',
  'omenOn', 'tribePerk', 'perkFx', 'fightStats', 'offerRelics', 'attachRelic', 'relicBonus', 'relicText', 'relLv', 'QUEST_MAX', 'QUEST_GOLD', 'OMEN2_ROUND', 'OMEN2_NO', 'tribeCount', 'castSpell', 'perkValue', 'questEase', 'relicValue', 'botChoose',
  'sellGold', 'brewAll', 'snap', 'NF_SPELL', 'ITEM', 'ITEM_LIST', 'ITEM_RAND', 'equipItem', 'eqN', 'purseGold', 'itemAH', 'SMART_SK', 'SMART', 'SMART_BIAS', 'tribesOf', 'isTribe', 'cardIs', 'spellTarget', 'playSpot',
  'isAmb', 'hasRoom', 'boardMax', 'perkOk', 'perkPool', 'offerQuests', 'offerBoons', 'offerRelics', 'oweCard', 'payCards', 'gild', 'strongest', 'QUEST_NO', 'tribePerk', 'shopSwap', 'attachRelic', 'AMB_MAX', 'POW_UP', 'GROW_LIST', 'GROW_ROUND', 'growOpts', 'growText', 'offerGrow', 'pwN', 'pwsOf', 'activePower', 'powerOf', 'GUEST_LIST', 'GUEST', 'guestTurn', 'offerGuest', 'dealWhy', 'fightSide', 'bloodOf', 'MOD_KEYS', 'heroPools', 'HFX', 'HERO_USE', 'shopSpells', 'tribeShort', 'POW_SEC', 'KW_BODY', 'BREW', 'POT_NEED', 'potNeed', 'potOn', 'potText', 'potGifts', 'brewAll', 'drinkPotion', 'SCROLL', 'SCROLL_LIST', 'SCROLL_MAX', 'GRAVE_MAX', 'buryIn', 'cardPow', 'isMoon', 'moonIn', 'moonSet', 'isWere', 'MOON_EVERY', 'SETS', 'setsOf', 'setsMask', 'FINE', 'fuseItems', 'breathOf', 'BV', 'cardCtx', 'potWorth', 'omenDraw', 'ambHand', 'mainTribe', 'offerGuest', 'BREATH_N',
  'mergeRating', 'mergeProgress', 'soloStrip', 'soloNamed', 'HIST_MAX', 'DONE_MAX',
  'dayKey', 'dailySeed', 'dailySetup', 'dailyGame', 'mergeDaily', 'dailyScore', 'dailyOk', 'DAILY_MAX',
  'BOSS', 'BOSS_LIST', 'TREK_CH', 'TREK_ROWS', 'TREK_LANDS', 'TREK_SQUADS', 'TREK_OPEN', 'TREK_LV', 'TREK_TRAITS', 'TRAIT', 'TREK_CAPS', 'LOOT_LIST', 'LOOT_IDS', 'GIFTS', 'giftText', 'giftWhy', 'TREK_EVENTS', 'TREK_EV', 'TREK_NODE', 'trekPow', 'TREK_MUL', 'BOSS_MUL', 'TREK_COIN', 'trekNew', 'trekNext', 'trekFoe', 'trekMap', 'trekGive', 'trekZ', 'trekPrize', 'trekShop', 'trekBot', 'trekHeal', 'trekAfter', 'trekStep', 'mergeTrek', 'mergeTrekp'];
function load(extra, glob) {
  const dir = path.join(__dirname, '..', 'src', 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '4').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const ctx = vm.createContext(Object.assign({ console, crypto: require('crypto').webcrypto }, glob || {}));
  return vm.runInContext(code + '\n;({' + NAMES.concat(extra || []).join(',') + '})', ctx);
}
module.exports = { load };
