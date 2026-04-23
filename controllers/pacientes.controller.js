console.log("controlador de pacientes");
const db = require("../db/db");
const fs = require("fs");
const path = require("path");

const index = (req, res) => {
  const sql = "SELECT * FROM autores";
  db.query(sql, (error, rows) => {
    if (error) {
      return res.status(500).json({ error: "Intente mas tarde" });
    }
    res.json(rows);
  });
};

const show = (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      p.*,
      s.bolsas_abiertas,
      s.bolsas_cerradas,
      s.colo_convexas,
      s.ileo_convexas,
      s.crema,
      s.polvo_cicatrizante,
      s.bolsas_urostomia,
      s.cateter_uretral
    FROM patients p
    LEFT JOIN patient_supplies s 
      ON p.id = s.patient_id
    WHERE p.id = ?
  `;

  db.query(sql, [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: "Intente más tarde" });
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: "Paciente no existe" });
    }

    res.json(rows[0]);
  });
};

const store = (req, res) => {
  const {
    dni,
    nombre,
    orden_compra,
    es_lejos,
    prescripcion_inicio,
    prescripcion_vencimiento,
  } = req.body;

  const conn = db; // si usás pool, esto cambia (después lo vemos)

  conn.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ error: "Error iniciando transacción" });
    }

    const sqlPatient = `
      INSERT INTO patients 
      (dni, nombre, orden_compra, es_lejos, prescripcion_inicio, prescripcion_vencimiento)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    conn.query(
      sqlPatient,
      [
        dni,
        nombre,
        orden_compra || 0,
        es_lejos || 0,
        prescripcion_inicio || null,
        prescripcion_vencimiento || null,
      ],
      (error, result) => {
        if (error) {
          return conn.rollback(() => {
            res.status(500).json({ error: "Error creando paciente" });
          });
        }

        const patientId = result.insertId;

        const sqlSupplies = `
          INSERT INTO patient_supplies (patient_id)
          VALUES (?)
        `;

        conn.query(sqlSupplies, [patientId], (error2) => {
          if (error2) {
            return conn.rollback(() => {
              res.status(500).json({ error: "Error creando insumos" });
            });
          }

          conn.commit((err) => {
            if (err) {
              return conn.rollback(() => {
                res.status(500).json({ error: "Error al guardar" });
              });
            }

            res.status(201).json({
              id: patientId,
              dni,
              nombre,
            });
          });
        });
      },
    );
  });
};

const update = (req, res) => {
  const { id } = req.params;

  const {
    dni,
    nombre,
    orden_compra,
    es_lejos,
    prescripcion_inicio,
    prescripcion_vencimiento,

    // supplies
    bolsas_abiertas,
    bolsas_cerradas,
    colo_convexas,
    ileo_convexas,
    crema,
    polvo_cicatrizante,
    bolsas_urostomia,
    cateter_uretral,
  } = req.body;

  db.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ error: "Error iniciando transacción" });
    }

    const sqlPatient = `
      UPDATE patients 
      SET 
        dni = ?,
        nombre = ?,
        orden_compra = ?,
        es_lejos = ?,
        prescripcion_inicio = ?,
        prescripcion_vencimiento = ?
      WHERE id = ?
    `;

    db.query(
      sqlPatient,
      [
        dni,
        nombre,
        orden_compra || 0,
        es_lejos || 0,
        prescripcion_inicio || null,
        prescripcion_vencimiento || null,
        id,
      ],
      (error, result) => {
        if (error) {
          return db.rollback(() => {
            res.status(500).json({ error: "Error actualizando paciente" });
          });
        }

        if (result.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({ error: "Paciente no existe" });
          });
        }

        const sqlSupplies = `
          UPDATE patient_supplies
          SET
            bolsas_abiertas = ?,
            bolsas_cerradas = ?,
            colo_convexas = ?,
            ileo_convexas = ?,
            crema = ?,
            polvo_cicatrizante = ?,
            bolsas_urostomia = ?,
            cateter_uretral = ?
          WHERE patient_id = ?
        `;

        db.query(
          sqlSupplies,
          [
            bolsas_abiertas || 0,
            bolsas_cerradas || 0,
            colo_convexas || 0,
            ileo_convexas || 0,
            crema || 0,
            polvo_cicatrizante || 0,
            bolsas_urostomia || 0,
            cateter_uretral || 0,
            id,
          ],
          (error2) => {
            if (error2) {
              return db.rollback(() => {
                res.status(500).json({ error: "Error actualizando insumos" });
              });
            }

            db.commit((err) => {
              if (err) {
                return db.rollback(() => {
                  res.status(500).json({ error: "Error al guardar" });
                });
              }

              res.json({ id, ...req.body });
            });
          },
        );
      },
    );
  });
};

const destroy = (req, res) => {
  const { id } = req.params;

  db.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ error: "Error iniciando transacción" });
    }

    db.query(
      "DELETE FROM patient_supplies WHERE patient_id = ?",
      [id],
      (error) => {
        if (error) {
          return db.rollback(() => {
            res.status(500).json({ error: "Error borrando insumos" });
          });
        }

        db.query(
          "DELETE FROM patients WHERE id = ?",
          [id],
          (error2, result) => {
            if (error2) {
              return db.rollback(() => {
                res.status(500).json({ error: "Error borrando paciente" });
              });
            }

            if (result.affectedRows === 0) {
              return db.rollback(() => {
                res.status(404).json({ error: "Paciente no existe" });
              });
            }

            db.commit(() => {
              res.json({ mensaje: "Paciente eliminado" });
            });
          },
        );
      },
    );
  });
};

module.exports = {
  index,
  show,
  update,
  store,
  destroy,
};
