exports.up = function (knex) {
  return knex.schema.alterTable("pais", function (table) {
    table.text("imagen_url").nullable();
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable("pais", function (table) {
    table.dropColumn("imagen_url");
  });
};
