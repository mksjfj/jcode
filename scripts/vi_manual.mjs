#!/usr/bin/env node
// Manual Vietnamese UI replacements for jcode surfaces that are built from
// dynamic format!/push_str calls (where exact-phrase tr() cannot help).
// Run from the repo root. Every replacement is idempotent: missing sources are
// reported, already-translated targets are left alone.

import fs from 'node:fs';

const edits = {
  'crates/jcode-tui/src/tui/ui_onboarding.rs': [
    ['"Esc to skip onboarding (log in later with /login)."', '"Esc để bỏ qua onboarding (đăng nhập sau bằng /login)."'],
    ['lozenge_pill_spans("Continue", focused)', 'lozenge_pill_spans("Tiếp tục", focused)'],
    ['lozenge_pill_spans("Continue", page.cursor == 0)', 'lozenge_pill_spans("Tiếp tục", page.cursor == 0)'],
    ['"Import less"', '"Nhập ít hơn"'],
    ['"Telemetry settings"', '"Cài đặt telemetry"'],
    ['center_cell("Yes")', 'center_cell("Có")'],
    ['center_cell("No")', 'center_cell("Không")'],
    ['"Your environment already disables telemetry (JCODE_NO_TELEMETRY)."', '"Môi trường của bạn đã tắt telemetry (JCODE_NO_TELEMETRY)."'],
    ['"Left/Right pick Yes/No. Esc goes back. Change later with /telemetry."', '"Trái/Phải chọn Có/Không. Esc quay lại. Đổi sau bằng /telemetry."'],
    ['"Welcome to jcode onboarding"', '"Chào mừng đến với jcode"'],
    ['"Use your keyboard to navigate."', '"Dùng bàn phím để điều hướng."'],
    ['"Importing your logins…"', '"Đang nhập thông tin đăng nhập…"'],
    ['"Hang tight, this only takes a moment."', '"Chờ chút, chỉ mất một lát."'],
    ['"We couldn\'t import those logins."', '"Không thể nhập thông tin đăng nhập đó."'],
    ['"No problem - you can log in directly."', '"Không sao - bạn có thể đăng nhập trực tiếp."'],
    ['"Press Enter to choose a provider (OpenAI, Anthropic, and more)."', '"Nhấn Enter để chọn nhà cung cấp (OpenAI, Anthropic, v.v.)."'],
    ['format!("Press H to have {agent} help fix this for you.")', 'format!("Nhấn H để {agent} giúp bạn sửa lỗi này.")'],
    ['"First, log in to get started."', '"Trước tiên, hãy đăng nhập để bắt đầu."'],
    ['"Press Enter to pick who to log in with (OpenAI, Anthropic, and more)."', '"Nhấn Enter để chọn đăng nhập bằng gì (OpenAI, Anthropic, v.v.)."'],
    ['"Choose how to get started. We found {found} existing login{}:"', '"Chọn cách bắt đầu. Tìm thấy {found} thông tin đăng nhập{}:"'],
    ['"Import:"', '"Nhập:"'],
    ['"How would you like to log in?"', '"Bạn muốn đăng nhập thế nào?"'],
    ['format!("Continue where you left off in {cli_label}?")', 'format!("Tiếp tục chỗ đang dở trong {cli_label}?")'],
    ['format!("Opens the resume menu automatically in {seconds_left}s…")', 'format!("Tự mở menu tiếp tục sau {seconds_left}s…")'],
    ['format!("Press 1-{} or type anything to start", suggestions.len())', 'format!("Nhấn 1-{} hoặc gõ bất kỳ để bắt đầu", suggestions.len())'],
    ['text("Serverless Jcode runtime".into(), accent)', 'text("Runtime Jcode serverless".into(), accent)'],
    ['"Sessions keep running in the cloud, even when your laptop sleeps.".into()', '"Phiên vẫn chạy trên cloud, kể cả khi laptop ngủ.".into()'],
    ['"Tools still run on this computer by default.".into()', '"Công cụ vẫn chạy trên máy này theo mặc định.".into()'],
    ['"Free: {} serverless session hours per user per month.",', '"Miễn phí: {} giờ phiên serverless mỗi người dùng mỗi tháng.",'],
    ['text("Local sessions remain unrestricted.".into(), dim)', 'text("Phiên cục bộ không bị giới hạn.".into(), dim)'],
    ['text("Create your free account with:".into(), accent)', 'text("Tạo tài khoản miễn phí bằng:".into(), accent)'],
    ['text("Your email:".into(), accent)', 'text("Email của bạn:".into(), accent)'],
    ['"Enter to send a sign-in code · Esc to go back".into()', '"Enter để gửi mã đăng nhập · Esc để quay lại".into()'],
    ['format!("We sent a 6-digit code to {email}")', 'format!("Đã gửi mã 6 chữ số tới {email}")'],
    ['text("Type the code · Esc to go back".into(), dim)', 'text("Nhập mã · Esc để quay lại".into(), dim)'],
    ['text("Continue with Google in your browser…".into(), accent)', 'text("Tiếp tục với Google trong trình duyệt…".into(), accent)'],
    ['text("Esc to go back".into(), dim)', 'text("Esc để quay lại".into(), dim)'],
    ['text("Working…".into(), dim)', 'text("Đang xử lý…".into(), dim)'],
    ['"Enter to choose · Esc to skip (not recommended)".into()', '"Enter để chọn · Esc để bỏ qua (không khuyến khích)".into()'],
  ],

  'crates/jcode-tui/src/tui/ui_input.rs': [
    ['"  shell mode · Enter runs locally"', '"  chế độ shell · Enter chạy cục bộ"'],
    ['"  shell mode · Enter runs on server"', '"  chế độ shell · Enter chạy trên server"'],
    ['"(history search) "', '"(tìm lịch sử) "'],
    ['"  ↑↓ select · ↵ insert · Esc cancel"', '"  ↑↓ chọn · ↵ chèn · Esc hủy"'],
    ['"  type to search history"', '"  gõ để tìm lịch sử"'],
    ['"  no matches"', '"  không có kết quả"'],
    ['"Session history: {tokens} tokens processed{compactions}; /clear starts fresh context"', '"Lịch sử phiên: {tokens} token đã xử lý{compactions}; /clear bắt đầu ngữ cảnh mới"'],
    ['"refreshing auth"', '"đang làm mới xác thực"'],
    ['"connecting"', '"đang kết nối"'],
    ['"sending context"', '"đang gửi ngữ cảnh"'],
    ['"waiting for response"', '"đang chờ phản hồi"'],
    ['"streaming"', '"đang stream"'],
    ['format!("retrying {}/{}", attempt, max)', 'format!("thử lại {}/{}", attempt, max)'],
    ['"existing websocket"', '"websocket hiện có"'],
    ['format!(" waiting for serverless reply… {elapsed}")', 'format!(" đang chờ phản hồi serverless… {elapsed}")'],
    ['format!(" working… {elapsed}")', 'format!(" đang làm việc… {elapsed}")'],
    ['"streaming…".to_string()', '"đang stream…".to_string()'],
    ['"response received, waiting for server"', '"đã nhận phản hồi, chờ máy chủ"'],
    ['"authenticating" => "refreshing auth"', '"authenticating" => "đang làm mới xác thực"'],
    ['"sending_request" => "sending context"', '"sending_request" => "đang gửi ngữ cảnh"'],
    ['"waiting_for_response" => "waiting for response"', '"waiting_for_response" => "đang chờ phản hồi"'],
    ['"completed" | "done" => "completed"', '"completed" | "done" => "hoàn tất"'],
    ['"failed" | "crashed" => "failed"', '"failed" | "crashed" => "thất bại"'],
    ['"stopped" => "stopped"', '"stopped" => "đã dừng"'],
    ['"cancelled" => "cancelled"', '"cancelled" => "đã hủy"'],
    ['"waiting" => "waiting"', '"waiting" => "đang chờ"'],
    ['"blocked" => "blocked"', '"blocked" => "bị chặn"'],
    ['"waiting_network" => "network disconnected, waiting to retry"', '"waiting_network" => "mất mạng, đang chờ thử lại"'],
    ['"ready" => "ready"', '"ready" => "sẵn sàng"'],
    ['"queued" => "queued"', '"queued" => "trong hàng đợi"'],
    ['_ => "idle",', '_ => "rảnh",'],
  ],

  'crates/jcode-tui/src/tui/ui_overlays.rs': [
    ['"No changelog entries available."', '"Không có mục changelog."'],
    ['"  Commands"', '"  Lệnh"'],
    ['"  Session"', '"  Phiên"'],
    ['"  Memory & Swarm"', '"  Bộ nhớ & Swarm"'],
    ['"  Auth & Accounts"', '"  Xác thực & Tài khoản"'],
    ['"  System"', '"  Hệ thống"'],
    ['"  More commands"', '"  Lệnh khác"'],
    ['"  Skills"', '"  Kỹ năng"'],
    ['"  Navigation"', '"  Điều hướng"'],
    ['"  Input & Editing"', '"  Nhập & Chỉnh sửa"'],
    ['"  Model Status"', '"  Trạng thái mô hình"'],
    ['" Esc to close · drag to select, release to copy · wheel/j/k scroll "', '" Esc để đóng · kéo để chọn, thả để copy · lăn chuột hoặc j/k để cuộn "'],
    ['" j/k move, d/u page, g/G top/bottom, c copy hash, q/Esc close "', '" j/k di chuyển, d/u lật trang, g/G đầu/cuối, c copy hash, q/Esc đóng "'],
    ['" Esc to close · mouse wheel/j/k scroll · Space/PageUp page · /help <cmd> for details "', '" Esc để đóng · lăn chuột hoặc j/k để cuộn · Space/PageUp lật trang · /help <lệnh> để xem chi tiết "'],
    ['"  ↑/↓ scroll, PgUp/PgDn page, c copy report, q/Esc close"', '"  ↑/↓ cuộn, PgUp/PgDn lật trang, c copy báo cáo, q/Esc đóng"'],
    ['"Activate skill"', '"Kích hoạt kỹ năng"'],
    ['"Exit jcode"', '"Thoát jcode"'],
  ],

  'crates/jcode-tui/src/tui/ui_header.rs': [
    ['format!("Account router on {host} · /account to manage · /login to add")', 'format!("Router tài khoản trên {host} · /account để quản lý · /login để thêm")'],
    ['"Account router · /account to manage · /login to add credential".to_string()', '"Router tài khoản · /account để quản lý · /login để thêm thông tin đăng nhập".to_string()'],
    ['"Updates"', '"Cập nhật"'],
  ],

  'crates/jcode-tui/src/tui/mod.rs': [
    ['Self::Skip => "Skip",', 'Self::Skip => "Bỏ qua",'],
  ],

  'crates/jcode-telemetry-core/src/categories.rs': [
    ['TelemetryCategory::Content => "Prompts and transcripts",', 'TelemetryCategory::Content => "Lời nhắc và bản ghi",'],
    ['TelemetryCategory::Usage => "Basic usage stats",', 'TelemetryCategory::Usage => "Thống kê sử dụng cơ bản",'],
    ['TelemetryCategory::Crashes => "Crash reports",', 'TelemetryCategory::Crashes => "Báo cáo sự cố",'],
    ['TelemetryCategory::Features => "Feature usage",', 'TelemetryCategory::Features => "Sử dụng tính năng",'],
    ['TelemetryCategory::Cost => "Token and cost usage",', 'TelemetryCategory::Cost => "Token và chi phí",'],
    ['TelemetryCategory::Accounts => "Connected accounts",', 'TelemetryCategory::Accounts => "Tài khoản đã kết nối",'],
    ['"Prompts, responses, reasoning, code, and tool input/output"', '"Lời nhắc, phản hồi, suy luận, mã và đầu vào/đầu ra công cụ"'],
    ['"Sessions, active days, version, installs and updates"', '"Phiên, ngày hoạt động, phiên bản, cài đặt và cập nhật"'],
    ['"Lets us see and fix crashes"', '"Giúp chúng tôi xem và sửa sự cố"'],
    ['"Onboarding steps, commands and tools used, feedback"', '"Bước onboarding, lệnh và công cụ đã dùng, phản hồi"'],
    ['"Model, provider, and token counts per request"', '"Số lượng mô hình, nhà cung cấp và token mỗi yêu cầu"'],
    ['"Which providers are connected, with account email"', '"Nhà cung cấp nào đã kết nối, kèm email tài khoản"'],
  ],
};

let missed = [];
for (const [file, pairs] of Object.entries(edits)) {
  const p = file;
  let text = fs.readFileSync(p, 'utf8');
  for (const [from, to] of pairs) {
    if (text.includes(to)) continue;
    if (!text.includes(from)) {
      missed.push(`${file}: ${from}`);
      continue;
    }
    text = text.split(from).join(to);
  }
  fs.writeFileSync(p, text);
}

if (missed.length) {
  console.error(`MISSED ${missed.length}:`);
  for (const m of missed) console.error('  ' + m);
} else {
  console.error('all manual replacements applied');
}
