// ===================== РИСУНКИ ПРАВИЛ ВЕРСИИ 12: Гильдия — мастера и вещи (19.12.2026) =====================
// Гильдия (me), механика «Снаряжение»: мастера куют вещи, вещи надевают на существ. Краски — медь, бронза, кожа, сукно, сталь;
// акцент — золото или раскалённый металл. Вещи и заклинания: правый верхний угол (x > 41, y < 7) пустой — там значок фракции.
Object.assign(PAL, {
  b2_copper: ['#B8652F', '#EBB083', '#FFC23A'],
  b2_bronze: ['#A87A3A', '#E6C489', '#FF7A2E'],
  b2_leather: ['#8A5530', '#D8A979', '#F2C230'],
  b2_steel: ['#7D8AA0', '#DCE3EC', '#FF8A2E'],
  b2_shine: ['#8C9AB0', '#E8EEF6', '#FFD84A'],
  b2_iron: ['#5A6274', '#B8C0CC', '#FF9A2E'],
  b2_cloth: ['#3E6E8E', '#B9D2E2', '#F2C230'],
  b2_wool: ['#9E3A35', '#E8A89A', '#F2C230'],
  b2_green: ['#3F7A4E', '#A9D2A8', '#F2C230'],
  b2_brass: ['#B0863E', '#ECD39A', '#3A7BD5'],
  b2_venom: ['#7D8AA0', '#DCE3EC', '#5FD04A'],
  b2_parch: ['#E2C98E', '#FFF3D0', '#C0392B'],
  b2_quench: ['#5E86A8', '#C4D8EA', '#FF8A2E'],
  b2_chest: ['#8A5530', '#D8A979', '#FFD84A'],
  b2_teal: ['#2F7F7A', '#A8DCD6', '#FFD84A'],
  b2_spike: ['#4F5868', '#B8C0CC', '#F2C230'],
});
Object.assign(GLYPH, {
  // ---------- мастера ----------
  // подмастерье в шапке, молоток над головой
  mg_helper: '<path d="M6 45C6 35 11 29 19 29C27 29 32 35 32 45Z" class="fo"/><path d="M13 34H25V45H13Z" class="fo"/><circle cx="19" cy="19" r="7.5" class="fo"/><path d="M11 17C11 10 15 7 20 7C25 7 28 10 28 15L32 14L28 18H11Z" class="fo"/><path d="M16.5 20v1M21.5 20v1M29 32L35 25"/><path d="M34 27L39 9" /><rect x="32" y="3" width="13" height="7.5" rx="1.5" class="f" transform="rotate(16 38.5 6.75)"/>',
  // кольчуга на манекене-треноге
  mg_armorer: '<path d="M24 37V43M24 41L15 46M24 41L33 46"/><circle cx="24" cy="6" r="3.5" class="fo"/><path d="M14 11H34L43 18L39 23L35 20V38H13V20L9 23L5 18Z" class="fo"/><path d="M20 11C20 15 28 15 28 11"/><path d="M15 21q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0M15 26q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0M15 31q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0"/><rect x="13" y="34" width="22" height="4.5" rx="1" class="f"/>',
  // носильщик под большим тюком, с посохом
  mg_porter: '<path d="M41 19L45 45"/><path d="M27 34L23 45M33 34L36 45"/><ellipse cx="15" cy="19" rx="12" ry="12.5" class="fo"/><path d="M3.5 15C10 18.5 20 18.5 26.5 15M3.5 23C10 26.5 20 26.5 26.5 23"/><path d="M10 8C8 3 13 1 15 5C17 1 22 3 20 8Z" class="f"/><path d="M23 21C27 19 33 20 36 23L35 35H25Z" class="fo"/><circle cx="34" cy="14" r="5.5" class="fo"/><path d="M35 25L41 23M24 13L30 22"/>',
  // наковальня, молот бьёт, искры
  mg_smith: '<path d="M4 26H33C39 26 43 28 45 31C41 32 37 32 33 32H30C28 33 27 35 27 38L33 40V45H11V40L17 38C17 35 16 33 14 32H8C5.5 32 4 30 4 26Z" class="fo"/><rect x="13.75" y="-2" width="4.5" height="17" rx="1.5" class="fo" transform="rotate(30 16 19)"/><rect x="7" y="14.5" width="18" height="9" rx="1.5" class="fo" transform="rotate(30 16 19)"/><path d="M33 9L35 14L40 16L35 18L33 23L31 18L26 16L31 14Z" class="f"/><path d="M41 18.5L42 21L44.5 22L42 23L41 25.5L40 23L37.5 22L40 21Z" class="f"/><path d="M27 23L30 21M37 8L39 5"/>',
  // ножницы и катушка ниток
  mg_tailor: '<path d="M5 3L17 20L13.5 23Z" class="fo"/><path d="M23 3L11 20L14.5 23Z" class="fo"/><path d="M12.5 23L8 31M15.5 23L20 31"/><circle cx="7" cy="36" r="5.5" class="fo"/><circle cx="21" cy="36" r="5.5" class="fo"/><circle cx="7" cy="36" r="2"/><circle cx="21" cy="36" r="2"/><circle cx="14" cy="21.5" r="1.3"/><rect x="29" y="14" width="12" height="25" class="f"/><path d="M29 19H41M29 24H41M29 29H41M29 34H41"/><rect x="26" y="9" width="18" height="5.5" rx="1.5" class="fo"/><rect x="26" y="38.5" width="18" height="5.5" rx="1.5" class="fo"/><path d="M29 34C25 36 26 42 22 45"/>',
  // тачка с хламом: чайник, шест с тряпкой
  mg_junk: '<path d="M35 24L43 4"/><path d="M43 4L35 6.5L39 11Z" class="f"/><path d="M17 24C17 17 21 13.5 26 13.5C31 13.5 34 17 34 24Z" class="fo"/><path d="M18 20C14 19 12 16 10 13"/><circle cx="26" cy="11.5" r="2.2" class="f"/><path d="M15 26L3 33"/><path d="M12 24H44L41 35H15Z" class="fo"/><path d="M19 35L17 44"/><circle cx="35" cy="38.5" r="6.5" class="fo"/><circle cx="35" cy="38.5" r="2.2" class="f"/>',
  // женщина-кузнец с косой и раскалённым клинком
  mg_bladesmith: '<path d="M33 3L37 8V31H29V8Z" class="f"/><path d="M33 9V29"/><path d="M5 45C5 35 10 28 17 28C24 28 29 33 30 39V45Z" class="fo"/><path d="M12 33H22V45H12Z" class="fo"/><path d="M11 16C8 22 8 28 4 33L8 35C12 30 12 23 14 18Z" class="fo"/><circle cx="18" cy="16" r="7.5" class="fo"/><path d="M10 18C9 10 13 5 19 5C24 5 27 9 26 14C22 11 16 11 10 18Z" class="fo"/><path d="M16 17v1M21 17v1"/><rect x="26" y="31" width="14" height="4" rx="1.5" class="fo"/><rect x="30.5" y="35" width="5" height="7" rx="1" class="fo"/><path d="M27 39L31 38"/>',
  // боец в стёганке и шапеле, круглый щит с молотом гильдии
  mg_fighter: '<path d="M4 45C4 35 9 29 18 29C26 29 30 33 31 38V45Z" class="fo"/><path d="M8 36L14 30M7 43L20 30M13 45L25 33M8 33L20 45M12 30L22 40"/><circle cx="18" cy="19" r="7" class="fo"/><ellipse cx="18" cy="13" rx="13" ry="3.2" class="fo"/><path d="M9.5 12.5C9.5 6 13 3 18 3C23 3 26.5 6 26.5 12.5Z" class="fo"/><path d="M15.5 19.5v1M20.5 19.5v1"/><circle cx="33" cy="34" r="11" class="fo"/><circle cx="33" cy="34" r="8"/><path d="M27 28.5H39V33H35.2V40H30.8V33H27Z" class="f"/>',
  // лупа над самоцветом
  mg_appraiser: '<rect x="29" y="25" width="7" height="20" rx="3" class="fo" transform="rotate(-45 32.5 35)"/><path d="M19 3A15 15 0 1 1 19 33A15 15 0 1 1 19 3ZM19 8A10 10 0 1 0 19 28A10 10 0 1 0 19 8Z" class="fo"/><path d="M13.5 13H24.5L28 18L19 27L10 18Z" class="f"/><path d="M10 18H28M16 13L15 18L19 27M22 13L23 18L19 27"/>',
  // сундук с припасами и большой ключ
  mg_quarter: '<path d="M5 20C5 13 9 9 15 9H33C39 9 43 13 43 20Z" class="fo"/><rect x="5" y="20" width="38" height="23" rx="1.5" class="fo"/><path d="M13 9.5V43M35 9.5V43M5 20H43"/><circle cx="12" cy="31" r="6" class="f"/><circle cx="12" cy="31" r="2.2"/><path d="M18 29.3H40V32.7H18Z" class="f"/><path d="M33 32.7H39V38H33Z" class="f"/><path d="M36 32.7V38"/>',
  // турнирное копьё с чашкой и большой шлем с плюмажем
  mg_lancer: '<path d="M20 1L13.5 41L4 38Z" class="fo"/><path d="M15 12L18.5 11M12 21L17.5 19.5M9 30L16 28"/><ellipse cx="9" cy="35" rx="9" ry="3.5" class="fo" transform="rotate(18 9 35)"/><path d="M8 38.5L6 46"/><path d="M27 13C23 7 25 2 31 2C37 2 40 5 37 9C41 9 43 12 41 15C37 13 32 12 27 13Z" class="f"/><path d="M19 17C19 14 23 13 31 13C39 13 43 14 43 17V38C43 41 38 44 31 44C24 44 19 41 19 38Z" class="fo"/><path d="M22 25H29M33 25H40M31 13V44M25 33v1M25 37v1M37 33v1M37 37v1"/>',
  // лавка с навесом: шлем на прилавке и монета
  mg_dealer: '<path d="M4 4H44V11C44 15 36 15 36 11C36 15 28 15 28 11C28 15 20 15 20 11C20 15 12 15 12 11C12 15 4 15 4 11Z" class="fo"/><path d="M12 4V11M20 4V11M28 4V11M36 4V11"/><path d="M9 34V27C9 21 13 18 19 18C25 18 29 21 29 27V34Z" class="fo"/><path d="M12 27H26M19 27V34"/><circle cx="37" cy="28" r="6" class="f"/><circle cx="37" cy="28" r="2.5"/><rect x="4" y="34" width="40" height="10" rx="1.5" class="fo"/><path d="M4 38.5H44"/>',
  // седой мастер в берете, с бородой и цепью-знаком
  mg_elder: '<path d="M4 45C4 35 11 29 24 29C37 29 44 35 44 45Z" class="fo"/><circle cx="24" cy="17" r="8.5" class="fo"/><path d="M15.5 16C15 26 19 33 24 37C29 33 33 26 32.5 16C31.5 20 29 22.5 27 22.5C26 21.5 22 21.5 21 22.5C19 22.5 16.5 20 15.5 16Z" class="fo"/><path d="M18.5 23.5C21 21.5 23 22 24 23.5C25 22 27 21.5 29.5 23.5M20.5 27L21.5 31M24 27V34M27.5 27L26.5 31M20.5 17v1.5M27.5 17v1.5"/><path d="M12 12C12 6 17 3 25 3C33 3 38 6 37 10C33 13 19 13 12 12Z" class="fo"/><path d="M10 31C12 41 36 41 38 31"/><circle cx="24" cy="41" r="4.5" class="f"/><circle cx="24" cy="41" r="1.6"/>',
  // рыцарь в новом сияющем доспехе — блики
  mg_client: '<path d="M5 45V38C5 32 10 28 16 27H32C38 28 43 32 43 38V45Z" class="fo"/><path d="M5 37C9 33 13 32 17 34M43 37C39 33 35 32 31 34M24 30V45M17 40H31"/><path d="M14 27V14C14 8 18 4 24 4C30 4 34 8 34 14V27C30 30 18 30 14 27Z" class="fo"/><path d="M16.5 15H31.5M24 19V27M20 21v2M28 21v2"/><path d="M39 2L40.8 7.2L46 9L40.8 10.8L39 16L37.2 10.8L32 9L37.2 7.2Z" class="f"/><path d="M10 33L11.2 36.3L14.5 37.5L11.2 38.7L10 42L8.8 38.7L5.5 37.5L8.8 36.3Z" class="f"/>',
  // здание цеха со ступенчатым фронтоном и вывеской
  mg_hall: '<path d="M3 45V22H6V17H10V12H13V7H23V12H26V17H30V22H33V45Z" class="fo"/><path d="M3 29H33M14 45V38C14 34 22 34 22 38V45M15 17H21V24H15Z"/><path d="M33 14H46M35 14L33 17M36 14V18M44 14V18"/><rect x="33" y="18" width="13" height="13" rx="1.5" class="f"/><path d="M36.5 22H42.5M39.5 22V28"/>',
  // чемпион: щит за спиной, шлем, поднятый кулак, талисман
  mg_champion: '<rect x="6.5" y="1" width="4.5" height="13" rx="1.5" class="fo" transform="rotate(-35 8.75 7.5)"/><rect x="3" y="12" width="15" height="4" rx="1.5" class="fo" transform="rotate(-35 10.5 14)"/><circle cx="10" cy="28" r="8.5" class="fo"/><circle cx="10" cy="28" r="2.5" class="f"/><path d="M8 45C8 35 13 30 22 30C29 30 33 33 35 38V45Z" class="fo"/><path d="M29 34L32 17H41L39 36Z" class="fo"/><rect x="30.5" y="4" width="12" height="13" rx="3" class="fo"/><path d="M30.5 9H42.5M34.5 4V9M38.5 4V9"/><circle cx="21" cy="21" r="7" class="fo"/><path d="M13 20C13 13 17 10 21 10C25 10 29 13 29 20Z" class="fo"/><path d="M21 20V25M17.5 23v1M24.5 23v1"/><circle cx="21" cy="39" r="3.2" class="f"/>',
  // великий молот сияет над большой наковальней
  mg_great: '<path d="M4 5L9 8M44 5L39 8M3 13H8M45 13H40M14 22L10 25M34 22L38 25"/><rect x="21.5" y="17" width="5" height="13" class="fo"/><rect x="10" y="3" width="28" height="14" rx="2.5" class="f"/><path d="M17 3V17M31 3V17"/><path d="M3 29H36C41 29 44.5 31 45.5 34C41 35 37 35 35 35H32C30 36 29 38 29 40L34 41V46H12V41L17 40C17 38 16 36 14 35H8C5 35 3 33 3 29Z" class="fo"/><path d="M3 32H35"/>',
  // открытый сундук, полный золота
  mg_treasurer: '<path d="M5 21L3 6C3 4.5 4.5 3.5 6 3.5H29C30.5 3.5 32 4.5 32 6L30 21Z" class="fo"/><path d="M4 12H31"/><path d="M2 26C4 20 8 17 12 18C14 14 19 13 22 15.5C25 13.5 30 15.5 31 19C33 20 34 23 34 26Z" class="f"/><circle cx="11" cy="22.5" r="2.6"/><circle cx="21" cy="19.5" r="2.6"/><circle cx="28.5" cy="22.5" r="2.6"/><rect x="2" y="26" width="32" height="18" rx="2" class="fo"/><path d="M2 31H34M9 26V44M27 26V44M18 33V37"/><circle cx="18" cy="40" r="3" class="f"/><rect x="36" y="21" width="10" height="23" rx="2" class="f"/><path d="M36 26.5H46M36 32H46M36 37.5H46"/>',

  // ---------- вещи ----------
  it_sword: '<path d="M24 2L29.5 9V31H18.5V9Z" class="fo"/><path d="M24 10V29"/><path d="M9 31H39C39 34 37 35.5 35 35.5H13C11 35.5 9 34 9 31Z" class="f"/><rect x="21" y="35.5" width="6" height="7" rx="1" class="fo"/><path d="M21 38.5H27"/><circle cx="24" cy="44" r="2.8" class="f"/>',
  it_mail: '<path d="M14 7H34L45 16L40 23L35 19V43H13V19L8 23L3 16Z" class="fo"/><path d="M19 7C19 12 29 12 29 7"/><path d="M15 18q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0M15 23q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0M15 28q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0M15 38q2.25 2.5 4.5 0t4.5 0t4.5 0t4.5 0"/><rect x="13" y="31" width="22" height="4" rx="1" class="f"/><rect x="21.5" y="30" width="5" height="6" rx="1"/>',
  it_banner: '<path d="M10 7V45"/><circle cx="10" cy="5" r="3" class="f"/><path d="M10 9H39L33 19L39 29H10Z" class="fo"/><path d="M10 9V29"/><circle cx="22" cy="19" r="5" class="f"/><path d="M6 45H14"/>',
  it_amulet: '<path d="M9 3C11 15 17 22 21 24M37 3C35 15 30 22 27 24"/><rect x="20" y="21" width="8" height="5" rx="1.5" class="fo"/><circle cx="24" cy="35" r="11" class="fo"/><circle cx="24" cy="35" r="7.5"/><path d="M24 29L29 35L24 41L19 35Z" class="f"/>',
  it_dagger: '<path d="M19 18H29V38L24 45L19 38Z" class="fo" transform="rotate(-45 22.5 22.5)"/><path d="M22.6 20H25.4V37L24 40L22.6 37Z" class="f" transform="rotate(-45 22.5 22.5)"/><path d="M12 13.5H36C36 16.5 34.5 18 32.5 18H15.5C13.5 18 12 16.5 12 13.5Z" class="fo" transform="rotate(-45 22.5 22.5)"/><rect x="21.5" y="4.5" width="5" height="9" rx="1" class="fo" transform="rotate(-45 22.5 22.5)"/><circle cx="24" cy="2.5" r="3.2" class="fo" transform="rotate(-45 22.5 22.5)"/><path d="M37.5 40C35.8 42.6 35 44 35 45.2C35 46.6 36.1 47.7 37.5 47.7C38.9 47.7 40 46.6 40 45.2C40 44 39.2 42.6 37.5 40Z" class="f"/>',
  it_cloak: '<path d="M24 3C16 3 12 9 12 16C12 22 9 30 5 44H43C39 30 36 22 36 16C36 9 32 3 24 3Z" class="fo"/><path d="M17 19C17 12 20 8.5 24 8.5C28 8.5 31 12 31 19C28 22 20 22 17 19Z"/><path d="M15 31L11 44M24 29V44M33 31L37 44M19 24L24 27L29 24"/><circle cx="24" cy="27" r="3.2" class="f"/>',
  it_spiked: '<path d="M6 15L0 6L13 11Z" class="f"/><path d="M4 20L-2 23L5 25Z" class="f"/><path d="M42 15L48 10L35 11Z" class="f"/><path d="M44 20L50 23L43 25Z" class="f"/><path d="M9 12C13 10 16 10 18 11C19 16 29 16 30 11C32 10 35 10 39 12L38 24C38 30 39 35 41 38C36 42 30 44 24 44C18 44 12 42 7 38C9 35 10 30 10 24Z" class="fo"/><path d="M3 21C3 14 7 10 12 10C14 10 15 11 16 12L13 24C8 24 4 23.5 3 21Z" class="fo"/><path d="M45 21C45 14 41 10 36 10C34 10 33 11 32 12L35 24C40 24 44 23.5 45 21Z" class="fo"/><path d="M24 36V43M11 33C18 36 30 36 37 33"/><path d="M24 16L29 25H19Z" class="f"/><path d="M24 25L29 34H19Z" class="f"/>',
  it_lance: '<path d="M24 -3L28.5 31H19.5Z" class="fo" transform="rotate(-45 24 24)"/><path d="M22 12L25.5 8M21 20L26.5 16M20 28L27.6 24" transform="rotate(-45 24 24)"/><path d="M24 28C31 28 35 33 35 39H13C13 33 17 28 24 28Z" class="f" transform="rotate(-45 24 24)"/><rect x="21" y="39" width="6" height="12" rx="2" class="fo" transform="rotate(-45 24 24)"/>',

  // ---------- заклинания ----------
  // заказ гильдии: свиток с молотом и восковой печатью
  sp_order: '<rect x="9" y="7" width="26" height="31" class="fo"/><rect x="5" y="3" width="34" height="7" rx="3.5" class="fo"/><rect x="5" y="35" width="34" height="7" rx="3.5" class="fo"/><rect x="14" y="13" width="14" height="6" rx="1"/><path d="M21 19V30M14 33H24"/><path d="M33 40L31 47M37 40L39 47"/><circle cx="35" cy="37" r="6.5" class="f"/><circle cx="35" cy="37" r="2.5"/>',
  // закалка: раскалённый клинок в бочке с водой, пар
  sp_temper: '<path d="M7 3L12 2L29 30L24 32Z" class="f"/><path d="M28 21C25 17 31 14 28 9M34 23C31 19 37 16 34 11M40 22C37 18 41 16 39 12"/><path d="M8 26H40L37 45H11Z" class="fo"/><ellipse cx="24" cy="26" rx="16" ry="3" class="fo"/><path d="M10 33H38M11.5 40H36.5M18 25.5L21 27M27 27L30 25.5"/>',
});
Object.assign(PAL_ID, {
  mg_helper: 'b2_copper',
  mg_armorer: 'b2_bronze',
  mg_porter: 'b2_leather',
  mg_smith: 'b2_iron',
  mg_tailor: 'b2_brass',
  mg_junk: 'b2_leather',
  mg_bladesmith: 'b2_copper',
  mg_fighter: 'b2_cloth',
  mg_appraiser: 'b2_bronze',
  mg_quarter: 'b2_leather',
  mg_lancer: 'b2_steel',
  mg_dealer: 'b2_cloth',
  mg_elder: 'b2_teal',
  mg_client: 'b2_shine',
  mg_hall: 'b2_copper',
  mg_champion: 'b2_bronze',
  mg_great: 'b2_iron',
  mg_treasurer: 'b2_chest',
  it_sword: 'b2_steel',
  it_mail: 'b2_steel',
  it_banner: 'b2_wool',
  it_amulet: 'b2_bronze',
  it_dagger: 'b2_venom',
  it_cloak: 'b2_green',
  it_spiked: 'b2_spike',
  it_lance: 'b2_cloth',
  sp_order: 'b2_parch',
  sp_temper: 'b2_quench',
});
