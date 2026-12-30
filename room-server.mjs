// Optional single room process for multiple frontend deployments.
import server, { exportGroups, importGroups } from "./api/room.js";
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
const file = process.env.LOPI_GROUP_FILE;
if (file) {
  if (existsSync(file)) importGroups(JSON.parse(readFileSync(file, "utf8")));
  let previous = "";
  const save = () => {
    const data = JSON.stringify(exportGroups());
    if (data === previous) return;
    writeFileSync(file + ".new", data, { mode: 0o600 });
    renameSync(file + ".new", file);
    previous = data;
  };
  setInterval(save, 2000).unref();
  for (const name of ["SIGINT", "SIGTERM"])
    process.on(name, () => {
      save();
      process.exit(0);
    });
}
server.listen(
  Number(process.env.PORT || 8080),
  process.env.HOST || "127.0.0.1",
  () => console.log("Room server listening", server.address().port),
);
