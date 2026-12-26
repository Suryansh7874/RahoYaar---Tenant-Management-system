import app from "./app";
import "dotenv/config";
import { startRentReminderScheduler } from "./jobs/rentReminder.job";

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`RahoYaar server running on port ${PORT}`);
  startRentReminderScheduler();
});