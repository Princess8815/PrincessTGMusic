# RPG item art and delivery

Every new item should ship with a purpose-designed icon. Assign an authored iconAsset or add a matching silhouette in script/item-art.js. The generic crate is a legacy fallback, not a finished icon. Check the hotbar, inventory and bank at normal game size.

Before granting real rewards, use deliverInventoryReward for inventory, then bank, then the Home Reward Chest. Use inventory.exchange for purchases and other resource trades so a full pack cannot take the payment without giving the item. Test a full pack and bank as well as normal delivery.

Run node --test tests/rpg-catalog-art.test.mjs when adding or registering items. The audit loads the base catalog and registered item families and fails if a built-in item uses the placeholder crate.
