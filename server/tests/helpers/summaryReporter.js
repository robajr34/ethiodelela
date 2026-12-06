import { spec } from "node:test/reporters";

/**
 * Wraps Node's built-in `spec` reporter and appends a final Passed / Failed summary.
 */
export default async function* summaryReporter(source) {
  const specStream = new spec();
  let summaryCounts = null;
  let leafPassed = 0;
  let leafFailed = 0;

  (async () => {
    try {
      for await (const event of source) {
        if (event.type === "test:summary" && event.data?.file === undefined) {
          summaryCounts = event.data.counts;
        } else if (
          event.type === "test:pass" &&
          event.data?.details?.type !== "suite"
        ) {
          leafPassed += 1;
        } else if (
          event.type === "test:fail" &&
          event.data?.details?.type !== "suite"
        ) {
          leafFailed += 1;
        }
        specStream.write(event);
      }
      specStream.end();
    } catch (err) {
      specStream.destroy(err);
    }
  })();

  for await (const chunk of specStream) {
    yield chunk;
  }

  const passed = summaryCounts?.passed ?? leafPassed;
  const failed = summaryCounts?.failed ?? leafFailed;
  const total = summaryCounts?.tests ?? passed + failed;

  yield `\n========================================\n`;
  yield `TEST RESULTS SUMMARY\n`;
  yield `  Passed : ${passed}\n`;
  yield `  Failed : ${failed}\n`;
  yield `  Total  : ${total}\n`;
  yield `========================================\n`;
}
