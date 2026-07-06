const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGODB_URI);

const Workspace = mongoose.model('Workspace', new mongoose.Schema({}, { strict: false }));

const check = async () => {
  const ws = await Workspace.findOne().sort({ createdAt: -1 });
  console.log(JSON.stringify(ws, null, 2));
  process.exit(0);
};

check();
