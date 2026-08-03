var Recipes = require('../data/canteen-recipes');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var COOK_STAMINA_COST = 10;

function getBuildingLevel(gameState) {
  var building = gameState.buildings && gameState.buildings.canteen;
  return building && building.level || 0;
}

function getRecipe(recipeId) {
  for (var i = 0; i < Recipes.length; i++) {
    if (Recipes[i].id === recipeId) return Recipes[i];
  }
  return null;
}

function findMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function initMealStock(gameState) {
  if (!gameState.preparedMeals) gameState.preparedMeals = {};
}

function cloneCost(cost) {
  var result = {};
  var keys = Object.keys(cost || {});
  for (var i = 0; i < keys.length; i++) result[keys[i]] = cost[keys[i]];
  return result;
}

var CanteenSystem = {
  getRecipes: function (gameState) {
    initMealStock(gameState);
    var level = getBuildingLevel(gameState);
    var result = [];
    for (var i = 0; i < Recipes.length; i++) {
      result.push({
        recipe: Recipes[i],
        unlocked: level >= Recipes[i].level,
        stock: gameState.preparedMeals[Recipes[i].id] || 0
      });
    }
    return result;
  },

  getRecipe: getRecipe,

  getMealStock: function (gameState, recipeId) {
    initMealStock(gameState);
    return gameState.preparedMeals[recipeId] || 0;
  },

  getTotalMealStock: function (gameState) {
    initMealStock(gameState);
    var total = 0;
    for (var i = 0; i < Recipes.length; i++) total += gameState.preparedMeals[Recipes[i].id] || 0;
    return total;
  },

  getCookSavePercent: function (cook) {
    var specialty = cook && MemberSystem.getSpecialtyBonus(cook.specialty);
    var specialtySave = specialty && specialty.foodSave || 0;
    var traitSave = MemberSystem.getTraitEffect(cook, 'cookingCostReduction');
    return Math.min(50, specialtySave + traitSave);
  },

  getCraftCost: function (recipeOrId, cook) {
    var recipe = typeof recipeOrId === 'string' ? getRecipe(recipeOrId) : recipeOrId;
    if (!recipe) return {};
    var result = cloneCost(recipe.cost);
    var savePercent = this.getCookSavePercent(cook);
    var keys = Object.keys(result);
    for (var i = 0; i < keys.length; i++) {
      result[keys[i]] = Math.max(1, Math.ceil(result[keys[i]] * (1 - savePercent / 100)));
    }
    return result;
  },

  getEligibleCooks: function (gameState) {
    var members = gameState.members || [];
    var result = [];
    for (var i = 0; i < members.length; i++) {
      if (MemberSystem.isAvailable(members[i]) && members[i].stamina >= COOK_STAMINA_COST) result.push(members[i]);
    }
    result.sort(function (a, b) {
      return CanteenSystem.getCookSavePercent(b) - CanteenSystem.getCookSavePercent(a);
    });
    return result;
  },

  canCraft: function (gameState, recipeId, cookId) {
    var recipe = getRecipe(recipeId);
    if (!recipe) return { success: false, reason: '未知菜谱' };
    if (getBuildingLevel(gameState) < recipe.level) {
      return { success: false, reason: '食堂达到 Lv.' + recipe.level + ' 后解锁' };
    }
    var cook = findMember(gameState, cookId);
    if (!cook || !MemberSystem.isAvailable(cook) || cook.stamina < COOK_STAMINA_COST) {
      return { success: false, reason: '制作人当前无法烹饪' };
    }
    var cost = this.getCraftCost(recipe, cook);
    if (!EconomySystem.hasMaterials(gameState, cost)) {
      return { success: false, reason: '基础食材不足', cost: cost, cook: cook, recipe: recipe };
    }
    return { success: true, cost: cost, cook: cook, recipe: recipe };
  },

  craftMeal: function (gameState, recipeId, cookId) {
    var check = this.canCraft(gameState, recipeId, cookId);
    if (!check.success) return check;
    EconomySystem.spendMaterials(gameState, check.cost);
    var staminaCost = MemberSystem.consumeStamina(check.cook, COOK_STAMINA_COST);
    initMealStock(gameState);
    gameState.preparedMeals[recipeId] = (gameState.preparedMeals[recipeId] || 0) + 1;
    return {
      success: true,
      recipe: check.recipe,
      cook: check.cook,
      cost: check.cost,
      savePercent: this.getCookSavePercent(check.cook),
      staminaCost: staminaCost,
      stock: gameState.preparedMeals[recipeId]
    };
  },

  serveMeal: function (gameState, recipeId) {
    var day = gameState.day || 1;
    if (gameState.lastMealDay === day) return { success: false, reason: '今天已经用过餐了' };
    var recipe = getRecipe(recipeId);
    if (!recipe) return { success: false, reason: '请选择要享用的餐食' };
    if (getBuildingLevel(gameState) < recipe.level) return { success: false, reason: '当前食堂等级无法供应该餐食' };
    initMealStock(gameState);
    if ((gameState.preparedMeals[recipeId] || 0) < 1) return { success: false, reason: '该餐食尚未制作' };

    var members = gameState.members || [];
    var diners = [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].status !== 'mission') diners.push(members[i]);
    }
    if (diners.length === 0) return { success: false, reason: '当前没有成员可以用餐' };

    var moraleBonus = 0;
    for (var b = 0; b < diners.length; b++) {
      moraleBonus = Math.max(moraleBonus, MemberSystem.getTraitEffect(diners[b], 'mealMoraleBonus'));
    }

    gameState.preparedMeals[recipeId]--;
    var recoveredHealth = 0;
    for (var j = 0; j < diners.length; j++) {
      MemberSystem.recoverStamina(diners[j], recipe.stamina);
      MemberSystem.updateMorale(diners[j], recipe.morale + moraleBonus);
      diners[j].mealPowerBonus = recipe.power;
      if (recipe.healthPercent > 0) {
        var beforeHealth = MemberSystem.getCurrentHealth(diners[j], gameState);
        MemberSystem.recoverHealth(diners[j], Math.ceil(MemberSystem.getMaxHealth(diners[j], gameState) * recipe.healthPercent / 100), gameState);
        recoveredHealth += MemberSystem.getCurrentHealth(diners[j], gameState) - beforeHealth;
      }
    }
    gameState.lastMealDay = day;
    gameState.lastMealRecipeId = recipe.id;
    return {
      success: true,
      diners: diners.length,
      recipe: recipe,
      moraleBonus: moraleBonus,
      recoveredHealth: recoveredHealth,
      stock: gameState.preparedMeals[recipeId]
    };
  },

  clearMealBuffs: function (gameState) {
    var members = gameState.members || [];
    for (var i = 0; i < members.length; i++) delete members[i].mealPowerBonus;
  },

  getRules: function () {
    return { cookStaminaCost: COOK_STAMINA_COST };
  }
};

module.exports = CanteenSystem;
