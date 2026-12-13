exports.up = function (knex) {
  return knex.schema.createTable("pais", function (table) {
    table.increments("id").primary();
    table.string("nombre", 100).notNullable();
    table.string("codigo", 10).notNullable().unique();
    table.boolean("estado").notNullable().defaultTo(true);
    table.timestamp("fecha_creado").notNullable().defaultTo(knex.fn.now());
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("pais");
};
