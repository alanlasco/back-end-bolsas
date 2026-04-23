const express = require("express");
const app = express();
require("dotenv").config();

const cors = require("cors");

// middlewares
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// rutas
app.use("/pacientes", require("./routes/pacientes.router"));
app.use("/auth", require("./routes/auth.router"));

// puerto
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
