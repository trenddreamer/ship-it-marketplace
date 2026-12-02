// Entry point: the write transaction every module saves through
// (`writeTransaction`), which waits its turn when another save holds the
// database instead of failing with a database-busy error.
export { writeTransaction } from "./lib/write-transaction";
