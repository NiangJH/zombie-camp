var Dialog = require('./dialog');
var TextBox = require('./text-box');
var SelectionPanel = require('./selection-panel');
var UpgradePanel = require('./upgrade-panel');
var SupplyPanel = require('./supply-panel');
var InventoryPanel = require('./inventory-panel');

var activeTextBox = null;

var UI = {
  showDialog: function(opts) {
    SelectionPanel.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    Dialog.show(opts);
  },

  hideDialog: function() {
    Dialog.hide();
  },

  showSelectionPanel: function(opts) {
    Dialog.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    SelectionPanel.show(opts);
  },

  hideSelectionPanel: function() {
    SelectionPanel.hide();
  },

  showUpgradePanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    UpgradePanel.show(opts);
  },

  showSupplyPanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    InventoryPanel.hide();
    SupplyPanel.show(opts);
  },

  showInventoryPanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.show(opts);
  },

  hideUpgradePanel: function() {
    UpgradePanel.hide();
  },

  showTextBox: function(opts) {
    if (activeTextBox) {
      activeTextBox.destroy();
    }
    activeTextBox = TextBox.create({
      x: opts.x || 50,
      y: opts.y || 950,
      w: opts.w || 650,
      h: opts.h || 300,
      onComplete: function() {
        if (activeTextBox) {
          activeTextBox.hide();
          activeTextBox.destroy();
          activeTextBox = null;
        }
        if (opts.onComplete) opts.onComplete();
      }
    });
    activeTextBox.setText(opts.lines || []);
    return activeTextBox;
  },

  hideTextBox: function() {
    if (activeTextBox) {
      activeTextBox.hide();
      activeTextBox.destroy();
      activeTextBox = null;
    }
  },

  update: function(dt) {
    SelectionPanel.update(dt);
    InventoryPanel.update(dt);
    if (activeTextBox && activeTextBox.isVisible()) {
      activeTextBox.update(dt);
    }
  },

  render: function() {
    if (activeTextBox && activeTextBox.isVisible()) {
      activeTextBox.render();
    }
    Dialog.render();
    SelectionPanel.render();
    UpgradePanel.render();
    SupplyPanel.render();
    InventoryPanel.render();
  },

  hasOverlay: function() {
    var hasTextBox = activeTextBox && activeTextBox.isVisible();
    return Dialog.isVisible() || SelectionPanel.isVisible() || UpgradePanel.isVisible() || SupplyPanel.isVisible() || InventoryPanel.isVisible() || hasTextBox;
  },

  clear: function() {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    if (activeTextBox) {
      activeTextBox.destroy();
      activeTextBox = null;
    }
  }
};

module.exports = UI;
