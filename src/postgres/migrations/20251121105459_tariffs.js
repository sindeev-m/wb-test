/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function up(knex) {
    return knex.schema.createTable("tariffs", (table) => {
        table.increments("id").primary();
        table.date("date").notNullable();
        table.string("warehouse_name", 255).notNullable(); 
        table.string("geo_name", 255).nullable();
        
        table.decimal("box_delivery_base", 10, 2).nullable();
        table.smallint("box_delivery_coef_expr").nullable(); 
        table.decimal("box_delivery_liter", 10, 2).nullable();
        
        table.decimal("box_delivery_marketplace_base", 10, 2).nullable();
        table.smallint("box_delivery_marketplace_coef_expr").nullable();
        table.decimal("box_delivery_marketplace_liter", 10, 2).nullable();
        
        table.decimal("box_storage_base", 10, 2).nullable();
        table.smallint("box_storage_coef_expr").nullable();
        table.decimal("box_storage_liter", 10, 2).nullable();
        
        table.date("dt_next_box").nullable();
        table.date("dt_till_max").nullable();
        
        table.timestamp("created_at").defaultTo(knex.fn.now());
        table.timestamp("updated_at").defaultTo(knex.fn.now());
        
        table.index("date");
        table.index("warehouse_name");
        
        table.unique(["date", "warehouse_name"]);

    });
}

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function down(knex) {
    return knex.schema.dropTable("tariffs");
}

