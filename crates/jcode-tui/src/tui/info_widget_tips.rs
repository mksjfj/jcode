use super::*;

const TIP_CYCLE_SECONDS: u64 = 15;
const STATUS_TIP_PERIOD_SECONDS: u64 = 90;
const STATUS_TIP_OFFSET_SECONDS: u64 = 28;
const STATUS_TIP_SHOW_SECONDS: u64 = 12;

struct Tip {
    text: String,
}

fn all_tips() -> Vec<Tip> {
    let mut tips = vec![
        "Ctrl+J / Ctrl+K để nhảy giữa các lời nhắc người dùng (Cmd+J / Cmd+K trên terminal macOS có chuyển Command)",
        "Ctrl+Shift+J / Ctrl+Shift+K để cuộn chat xuống/lên một dòng",
        "Ctrl+G để đánh dấu vị trí cuộn - nhấn lại để quay về",
        "Swarm tự hình thành khi nhiều phiên dùng chung một repo - chúng phối hợp kế hoạch, chia sẻ ngữ cảnh và theo dõi xung đột tệp",
        "Bộ nhớ được lưu trong đồ thị với embedding ngữ nghĩa - truy hồi tìm được sự kiện liên quan kể cả khi bạn dùng từ khác",
        "Chế độ nền chạy chu kỳ khi bạn vắng mặt - duy trì bộ nhớ, nén ngữ cảnh và làm việc chủ động",
        "Chu kỳ nền có thể gửi email tóm tắt và bạn có thể trả lời bằng chỉ dẫn cho lần chạy sau",
        "Alt+B đưa công cụ chạy lâu xuống nền - agent tiếp tục làm việc và có thể kiểm tra sau bằng công cụ `bg`",
        "Hầu hết terminal có thể bật sao chép khi bôi đen - không cần Ctrl+C. Kiểm tra cài đặt terminal mục 'copy on select'",
        "Alt+G hiện git log của dự án. /diff xoay vòng chế độ diff: Tắt, Nội tuyến, Ghim, Tệp. Shift+Tab xoay vòng model yêu thích. Ghim hiện mọi diff ở khung bên. Tệp hiện toàn bộ tệp với thay đổi được tô sáng, đồng bộ theo vị trí cuộn",
    ];
    if crate::config::config().features.mermaid {
        tips.insert(3, "```mermaid code blocks render as diagrams");
    }
    // Mac keyboards label this modifier ⌥, not Alt, so rewrite hints there.
    let alt = jcode_tui_core::keybind::alt_label();
    tips.into_iter()
        .map(|text| Tip {
            text: text.replace("Alt+", &format!("{alt}+")),
        })
        .collect()
}

static TIP_STATE: Mutex<Option<(usize, Instant)>> = Mutex::new(None);

fn current_tip(_max_width: usize) -> Tip {
    let tips = all_tips();
    let mut guard = TIP_STATE.lock().unwrap_or_else(|e| e.into_inner());
    let now = Instant::now();
    let (idx, last) = guard.get_or_insert_with(|| (0, now));

    let should_advance = now.duration_since(*last).as_secs() >= TIP_CYCLE_SECONDS;
    if should_advance {
        *idx = (*idx + 1) % tips.len();
        *last = now;
    }

    let i = *idx % tips.len();
    drop(guard);
    Tip {
        text: tips[i].text.clone(),
    }
}

pub(crate) fn occasional_status_tip(max_width: usize, elapsed_secs: u64) -> Option<String> {
    if max_width < 16 {
        return None;
    }

    let cycle_pos = elapsed_secs % STATUS_TIP_PERIOD_SECONDS;
    let show_until = STATUS_TIP_OFFSET_SECONDS + STATUS_TIP_SHOW_SECONDS;
    if cycle_pos < STATUS_TIP_OFFSET_SECONDS || cycle_pos >= show_until {
        return None;
    }

    let prefix = "💡 ";
    let available = max_width.saturating_sub(prefix.chars().count());
    if available < 12 {
        return None;
    }

    let tip = current_tip(available);
    Some(format!("{}{}", prefix, clip(&tip.text, available)))
}

fn wrap_tip_text(text: &str, width: usize) -> Vec<String> {
    if width == 0 {
        return vec![text.to_string()];
    }
    let mut lines = Vec::new();
    let mut remaining = text;
    while !remaining.is_empty() {
        if remaining.len() <= width {
            lines.push(remaining.to_string());
            break;
        }
        let mut boundary = width.min(remaining.len());
        while boundary > 0 && !remaining.is_char_boundary(boundary) {
            boundary -= 1;
        }
        let split = remaining[..boundary].rfind(' ').unwrap_or(boundary);
        let (line, rest) = remaining.split_at(split);
        lines.push(line.to_string());
        remaining = rest.trim_start();
    }
    lines
}

/// Border layout: `💡 Did you know?` top-left, the wrapped tip in the body.
pub(super) fn render_tips_widget(inner: Rect) -> super::frame::Framed {
    let w = inner.width as usize;
    let tip = current_tip(w);
    let wrapped = wrap_tip_text(&tip.text, w);

    let lines: Vec<Line<'static>> = wrapped
        .into_iter()
        .map(|line_text| {
            Line::from(Span::styled(
                line_text,
                Style::default().fg(rgb(160, 160, 175)),
            ))
        })
        .collect();

    super::frame::Framed::body(lines)
        .title(Line::from(vec![
            Span::styled("💡 ", Style::default().fg(rgb(255, 210, 80))),
            super::frame::label("Bạn có biết?"),
        ]))
        .footer(super::frame::dim(format!("rotates {TIP_CYCLE_SECONDS}s")))
}

#[cfg(test)]
mod footer_tests {
    use super::*;

    #[test]
    fn tip_footer_explains_rotation_not_content() {
        let card = render_tips_widget(Rect::new(0, 0, 40, 10));
        assert_eq!(card.footer.unwrap().to_string(), "rotates 15s");
        assert!(!card.lines.is_empty());
    }
}
