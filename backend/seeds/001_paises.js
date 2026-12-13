exports.seed = async function (knex) {
  const resultado = await knex("pais").count({ total: "id" }).first();

  if (Number(resultado.total) > 0) {
    console.log("La tabla pais ya contiene datos. Se omite la semilla.");
    return;
  }

  await knex("pais").insert([
    { nombre: "Ecuador", codigo: "EC" },
    { nombre: "Colombia", codigo: "CO" },
    { nombre: "Estados Unidos", codigo: "US" },
    { nombre: "Perú", codigo: "PE" },
    { nombre: "Brasil", codigo: "BR" },
    { nombre: "Argentina", codigo: "AR" },
    { nombre: "Chile", codigo: "CL" },
    { nombre: "México", codigo: "MX" },
    { nombre: "España", codigo: "ES" },
    { nombre: "Japón", codigo: "JP" }
  ]);

  console.log("Países de ejemplo insertados correctamente.");
};
