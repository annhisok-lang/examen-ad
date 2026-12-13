const { Model } = require("objection");
require("../config/db");

class Pais extends Model {
  static get tableName() {
    return "pais";
  }

  static get idColumn() {
    return "id";
  }

  static obtenerTodos() {
    return this.query().orderBy("id", "asc");
  }

  static obtenerPorId(id) {
    return this.query().findById(id);
  }

  static crear(datos) {
    return this.query().insertAndFetch(datos);
  }

  static actualizar(id, datos) {
    return this.query().patchAndFetchById(id, datos);
  }

  static eliminar(id) {
    return this.query().deleteById(id);
  }

  static codigoExiste(codigo, excluirId = null) {
    const consulta = this.query().findOne({ codigo });

    if (excluirId !== null) {
      consulta.whereNot("id", excluirId);
    }

    return consulta;
  }
}

module.exports = Pais;
