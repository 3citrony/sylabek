// Słowa podzielone na sylaby, z obrazkiem (emoji).
// Poziom 1: krótkie słowa z otwartych sylab (ma-ma, ko-za).
// Poziom 2: sylaby zamknięte i słowa jednosylabowe (kot, ba-nan).
// Poziom 3: dłuższe słowa (3 i więcej sylab).
window.SLOWA = {
  1: [
    ["ma-ma", "👩"], ["ta-ta", "👨"], ["lo-dy", "🍦"], ["ko-za", "🐐"],
    ["ry-ba", "🐟"], ["so-wa", "🦉"], ["ża-ba", "🐸"], ["ku-ra", "🐔"],
    ["zu-pa", "🍲"], ["no-ga", "🦵"], ["rę-ka", "✋"], ["o-ko", "👁️"],
    ["u-cho", "👂"], ["wo-da", "💧"], ["bu-ty", "👟"], ["dy-nia", "🎃"],
    ["ko-ło", "⭕"], ["ra-ma", "🖼️"], ["lu-pa", "🔍"], ["ko-sa", "🌾"]
  ],
  2: [
    ["kot", "🐱"], ["dom", "🏠"], ["lis", "🦊"], ["ser", "🧀"],
    ["nos", "👃"], ["sok", "🧃"], ["lew", "🦁"], ["pies", "🐶"],
    ["ba-lon", "🎈"], ["ba-nan", "🍌"], ["ro-wer", "🚲"], ["mo-tyl", "🦋"],
    ["ze-bra", "🦓"], ["ar-buz", "🍉"], ["za-mek", "🏰"], ["au-to", "🚗"],
    ["pił-ka", "⚽"], ["kacz-ka", "🦆"], ["mał-pa", "🐒"], ["kro-wa", "🐄"],
    ["ty-grys", "🐯"], ["mle-ko", "🥛"], ["słoń", "🐘"], ["czap-ka", "🧢"]
  ],
  3: [
    ["pa-pu-ga", "🦜"], ["ko-ro-na", "👑"], ["ra-kie-ta", "🚀"], ["sa-mo-lot", "✈️"],
    ["cy-try-na", "🍋"], ["po-mi-dor", "🍅"], ["ce-bu-la", "🧅"], ["pa-ra-sol", "☂️"],
    ["lo-ko-mo-ty-wa", "🚂"], ["wi-no-gro-na", "🍇"], ["tru-skaw-ka", "🍓"], ["mar-chew-ka", "🥕"],
    ["pin-gwin", "🐧"], ["śli-mak", "🐌"], ["bie-dron-ka", "🐞"], ["wie-lo-ryb", "🐳"]
  ]
};

// Spółgłoski do ćwiczenia sylab (kolejność mniej więcej od najłatwiejszych).
window.SPOLGLOSKI = ["M", "T", "L", "P", "B", "D", "K", "S", "W", "Z", "R", "N", "G", "J", "C", "F", "H", "Ł", "Ż", "SZ", "CZ"];
window.SAMOGLOSKI = ["A", "E", "I", "O", "U", "Y"];
