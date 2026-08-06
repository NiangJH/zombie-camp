var Items = require('../data/items');
var EconomySystem = require('./economy');

var BASE_PRICES = {
  weapon: { N: 50, R: 120, SR: 300, SSR: 800 },
  armor: { N: 40, R: 100, SR: 250, SSR: 700 }
};

var MATERIAL_ITEMS = [
  { id: 'mat_food', name: '罐头食品×10', type: 'material', material: 'food', amount: 10, basePrice: 30 },
  { id: 'mat_medkit', name: '医疗包×2', type: 'material', material: 'medkit', amount: 2, basePrice: 80 },
  { id: 'mat_electronics', name: '电子元件×1', type: 'material', material: 'electronics', amount: 1, basePrice: 150 }
];

function randomVariance(base) {
  var factor = 0.8 + Math.random() * 0.4;
  return Math.round(base * factor);
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function buildPool() {
  var pool = [];
  for (var i = 0; i < Items.weapons.length; i++) {
    var w = Items.weapons[i];
    pool.push({ item: w, category: 'weapon', basePrice: BASE_PRICES.weapon[w.tier] || 50 });
  }
  for (var j = 0; j < Items.armors.length; j++) {
    var a = Items.armors[j];
    pool.push({ item: a, category: 'armor', basePrice: BASE_PRICES.armor[a.tier] || 40 });
  }
  for (var k = 0; k < MATERIAL_ITEMS.length; k++) {
    var m = MATERIAL_ITEMS[k];
    pool.push({ item: m, category: 'material', basePrice: m.basePrice });
  }
  return pool;
}

function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

var MerchantSystem = {
  generateShop: function (gameState) {
    var pool = buildPool();
    shuffle(pool);
    var count = randomInt(3, 6);
    var shop = [];

    for (var i = 0; i < count && i < pool.length; i++) {
      var entry = pool[i];
      shop.push({
        item: entry.item,
        price: randomVariance(entry.basePrice),
        sold: false
      });
    }

    gameState.merchantShop = shop;
    gameState.merchantAvailable = true;
    return shop;
  },

  canBuy: function (gameState, shopIndex) {
    if (!gameState.merchantShop) return false;
    var entry = gameState.merchantShop[shopIndex];
    if (!entry || entry.sold) return false;
    return (gameState.money || 0) >= entry.price;
  },

  buy: function (gameState, shopIndex) {
    if (!this.canBuy(gameState, shopIndex)) return false;
    var entry = gameState.merchantShop[shopIndex];

    if (!EconomySystem.spendMoney(gameState, entry.price)) return false;
    entry.sold = true;

    var item = entry.item;
    if (item.type === 'material') {
      EconomySystem.addMaterial(gameState, item.material, item.amount);
    } else {
      EconomySystem.addItem(gameState, item);
    }
    return true;
  },

  isAvailable: function (gameState) {
    return !!gameState.merchantAvailable;
  },

  dismiss: function (gameState) {
    gameState.merchantAvailable = false;
    gameState.merchantShop = [];
  }
};

module.exports = MerchantSystem;
