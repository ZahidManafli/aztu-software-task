import 'dotenv/config';
import { createApp } from './app';

const PORT = process.env.PORT ? Number(process.env.PORT) : 8000;

const app = createApp();
app.listen(PORT, () => {
  console.log(`Kitabxana API http://localhost:${PORT} ünvanında işləyir`);
});
