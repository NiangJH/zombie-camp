var MemberSystem = require('./member');
var StarSystem = require('./star');

function getStatus(member) {
  if (member && member.injury) return 'injured';
  var status = member && member.status || 'idle';
  return status === 'injured' ? 'idle' : status;
}

function hasUnlockedTrait(member, traitName) {
  var traits = MemberSystem.getUnlockedTraits(member);
  for (var i = 0; i < traits.length; i++) {
    if (traits[i].name === traitName) return true;
  }
  return false;
}

function compareNumber(first, second, direction) {
  if (first === second) return 0;
  return direction === 'asc' ? first - second : second - first;
}

var TeamViewSystem = {
  getStatus: getStatus,

  getTraitNames: function (members) {
    var names = [];
    members = members || [];
    for (var i = 0; i < members.length; i++) {
      var traits = MemberSystem.getUnlockedTraits(members[i]);
      for (var j = 0; j < traits.length; j++) {
        if (names.indexOf(traits[j].name) === -1) names.push(traits[j].name);
      }
    }
    return names.sort();
  },

  apply: function (gameState, members, options) {
    options = options || {};
    var result = (members || []).filter(function (member) {
      if (options.star && StarSystem.getStar(member) !== Number(options.star)) return false;
      if (options.status && options.status !== 'all' && getStatus(member) !== options.status) return false;
      if (options.trait && options.trait !== 'all' && !hasUnlockedTrait(member, options.trait)) return false;
      return true;
    });
    var sort = options.sort || 'default';
    if (sort === 'default') return result;
    var parts = sort.split('_');
    var key = parts[0];
    var direction = parts[1] || 'desc';
    result.sort(function (first, second) {
      var firstValue = key === 'star'
        ? StarSystem.getStar(first)
        : MemberSystem.getCombatPower(first, gameState);
      var secondValue = key === 'star'
        ? StarSystem.getStar(second)
        : MemberSystem.getCombatPower(second, gameState);
      var compared = compareNumber(firstValue, secondValue, direction);
      if (compared !== 0) return compared;
      return String(first.name || '').localeCompare(String(second.name || ''));
    });
    return result;
  }
};

module.exports = TeamViewSystem;
