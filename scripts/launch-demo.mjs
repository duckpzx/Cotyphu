import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const demoUrl = "http://localhost:3000/?demo=showcase";

async function readDemoPage() {
  let response;
  try {
    response = await fetch(demoUrl.replace("localhost", "127.0.0.1"), { signal: AbortSignal.timeout(1500) });
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return false;
    throw new Error("Cổng 3000 không phản hồi. Kiểm tra tiến trình đang chạy rồi thử lại.");
  }
  if (!response.ok || !(await response.text()).includes('id="cp-demo-dialog"')) {
    throw new Error("Cổng 3000 đang chạy một ứng dụng khác hoặc chưa có bản game hỗ trợ demo.");
  }
  return true;
}

function openDemoBrowser() {
  const opener = process.platform === "win32"
    ? ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", `Start-Process '${demoUrl}'`]
    : [process.platform === "darwin" ? "open" : "xdg-open", demoUrl];
  const browser = spawn(opener[0], opener.slice(1), { stdio: "ignore", windowsHide: true });
  browser.once("error", () => console.log(`Mở trình duyệt tại ${demoUrl}`));
  browser.once("exit", code => { if (code !== 0) console.log(`Mở trình duyệt tại ${demoUrl}`); });
}

let server;
try {
  if (!(await readDemoPage())) {
    server = spawn(process.execPath, ["--use-system-ca", "server.js"], { stdio: "inherit" });
    let launchError;
    server.once("error", error => { launchError = error; });
    const deadline = Date.now() + 30000;
    while (!(await readDemoPage())) {
      if (launchError) throw launchError;
      if (server.exitCode !== null || server.signalCode !== null) throw new Error("Máy chủ game đã dừng khi chuẩn bị demo.");
      if (Date.now() >= deadline) throw new Error("Máy chủ chưa sẵn sàng sau 30 giây. Kiểm tra cấu hình và cơ sở dữ liệu.");
      await delay(300);
    }
  }
  console.log(`Chế độ trình diễn ${demoUrl}`);
  openDemoBrowser();
} catch (error) {
  console.error(error.message);
  if (server?.exitCode === null && server?.pid) server.kill();
  process.exitCode = 1;
}
