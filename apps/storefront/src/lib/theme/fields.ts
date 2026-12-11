// Fields a product query must request for any theme's product card to render
// fully. Part of the core, so a theme cannot make listings fetch less.
export const PRODUCT_CARD_FIELDS =
  "*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+metadata,+product_detail.*,+brand.*,*categories"
