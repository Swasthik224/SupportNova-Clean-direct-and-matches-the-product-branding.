import 'dotenv/config';
import http from 'http';
import bcrypt from 'bcrypt';

const { default: app } = await import('./src/app.js');
const { connectDB } = await import('./src/config/db.js');
const { initSocket } = await import('./src/services/socket/index.js');
const { User } = await import('./src/models/index.js');

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing from .env');
await connectDB();

const { SUPER_ADMIN_EMAIL: email, SUPER_ADMIN_PASSWORD: password } = process.env;
if (email && password && !(await User.exists({ role: 'superadmin' }))) {
  await User.create({ name: 'Owner', email, role: 'superadmin', password: await bcrypt.hash(password, 12) });
}

const server = http.createServer(app);
initSocket(server);
const port = process.env.PORT || 5000;
server.listen(port, () => console.log(`API on http://localhost:${port}`));
