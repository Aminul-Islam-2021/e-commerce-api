import MediaCleanupService from "./media.cleanup.service.js";
import MediaCleanup from "./mediaCleanup.model.js";

const INTERVAL = 30_000;

export const startMediaCleanupWorker = () => {
  console.log("Media cleanup worker started");

  let running = false;

  const run = async () => {
    if (running) return;

    running = true;

    try {
      await MediaCleanupService.runBatch(10);
    } catch (error) {
      console.error(
        "Media cleanup worker failed:",
        error
      );
    } finally {
      running = false;
    }
  };

  // Recover jobs abandoned by a crashed worker
  const recoverStaleJobs = async () => {
    const staleTime = new Date(
      Date.now() - 10 * 60 * 1000
    );

    await MediaCleanup.updateMany(
      {
        status: "processing",
        lockedAt: { $lt: staleTime },
      },
      {
        $set: {
          status: "pending",
          nextRunAt: new Date(),
        },
        $unset: {
          lockedAt: 1,
        },
      }
    );
  };

  // Run recovery on startup
  recoverStaleJobs()
    .then(run)
    .catch(console.error);

  // Periodic execution
  const timer = setInterval(run, INTERVAL);

  return () => clearInterval(timer);
};