console.log("controlador de pacientes");
const db = require("../db/db");

const index = (req, res) => {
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
  `;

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
      s.*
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

    estado = "activo",
    motivo_baja = null,
    fecha_baja = null,

    prescripcion_inicio,
    prescripcion_vencimiento,

    bolsas_abiertas = 0,
    bolsas_cerradas = 0,
    colo_convexas = 0,
    ileo_convexas = 0,
    crema = 0,
    polvo_cicatrizante = 0,
    bolsas_urostomia = 0,
    cateter_uretral = 0,
  } = req.body;

  if (!dni || !nombre) {
    return res.status(400).json({ error: "dni y nombre son obligatorios" });
  }

  db.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ error: "Error iniciando transacción" });
    }

    const sqlPatient = `
      INSERT INTO patients 
      (
        dni,
        nombre,
        orden_compra,
        es_lejos,
        estado,
        motivo_baja,
        fecha_baja,
        prescripcion_inicio,
        prescripcion_vencimiento
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      sqlPatient,
      [
        dni,
        nombre,
        orden_compra ?? 0,
        es_lejos ?? 0,

        estado,
        motivo_baja,
        fecha_baja,

        prescripcion_inicio ?? null,
        prescripcion_vencimiento ?? null,
      ],
      (error, result) => {
        if (error) {
          return db.rollback(() => {
            res.status(500).json({ error: "Error creando paciente" });
          });
        }

        const patientId = result.insertId;

        const sqlSupplies = `
          INSERT INTO patient_supplies (
            patient_id,
            bolsas_abiertas,
            bolsas_cerradas,
            colo_convexas,
            ileo_convexas,
            crema,
            polvo_cicatrizante,
            bolsas_urostomia,
            cateter_uretral
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(
          sqlSupplies,
          [
            patientId,
            bolsas_abiertas,
            bolsas_cerradas,
            colo_convexas,
            ileo_convexas,
            crema,
            polvo_cicatrizante,
            bolsas_urostomia,
            cateter_uretral,
          ],
          (error2) => {
            if (error2) {
              return db.rollback(() => {
                res.status(500).json({ error: "Error creando insumos" });
              });
            }

            db.commit(() => {
              res.status(201).json({ id: patientId });
            });
          },
        );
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

    estado,
    motivo_baja,
    fecha_baja,

    prescripcion_inicio,
    prescripcion_vencimiento,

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

        estado = ?,
        motivo_baja = ?,
        fecha_baja = ?,

        prescripcion_inicio = ?,
        prescripcion_vencimiento = ?

      WHERE id = ?
    `;

    db.query(
      sqlPatient,
      [
        dni,
        nombre,
        orden_compra ?? 0,
        es_lejos ?? 0,

        estado ?? "activo",
        motivo_baja ?? null,
        fecha_baja ?? null,

        prescripcion_inicio ?? null,
        prescripcion_vencimiento ?? null,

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
          INSERT INTO patient_supplies (
            patient_id,
            bolsas_abiertas,
            bolsas_cerradas,
            colo_convexas,
            ileo_convexas,
            crema,
            polvo_cicatrizante,
            bolsas_urostomia,
            cateter_uretral
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            bolsas_abiertas = VALUES(bolsas_abiertas),
            bolsas_cerradas = VALUES(bolsas_cerradas),
            colo_convexas = VALUES(colo_convexas),
            ileo_convexas = VALUES(ileo_convexas),
            crema = VALUES(crema),
            polvo_cicatrizante = VALUES(polvo_cicatrizante),
            bolsas_urostomia = VALUES(bolsas_urostomia),
            cateter_uretral = VALUES(cateter_uretral)
        `;

        db.query(
          sqlSupplies,
          [
            id,
            bolsas_abiertas ?? 0,
            bolsas_cerradas ?? 0,
            colo_convexas ?? 0,
            ileo_convexas ?? 0,
            crema ?? 0,
            polvo_cicatrizante ?? 0,
            bolsas_urostomia ?? 0,
            cateter_uretral ?? 0,
          ],
          (error2) => {
            if (error2) {
              return db.rollback(() => {
                res.status(500).json({ error: "Error actualizando insumos" });
              });
            }

            db.commit(() => {
              res.json({ id });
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
  store,
  update,
  destroy,
};
