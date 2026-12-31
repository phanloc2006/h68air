use std::sync::{Arc, Mutex};

/// Maps Windows PS/2 Set-1 scan code + E0 extended flag to exact HERO68_KEYS index (0..67).
/// Hardware scan codes are keyboard-layout-independent and distinguish Left/Right modifiers cleanly.
fn scan_code_to_hero68_index(make_code: u16, e0: bool) -> Option<usize> {
    if e0 {
        return match make_code {
            0x52 => Some(14), // Insert
            0x53 => Some(29), // Delete
            0x49 => Some(43), // PageUp
            0x48 => Some(56), // ArrowUp
            0x51 => Some(57), // PageDown
            0x5B => Some(59), // MetaLeft (Win)
            0x38 => Some(62), // AltRight
            0x1D => Some(64), // ControlRight
            0x4B => Some(65), // ArrowLeft
            0x50 => Some(66), // ArrowDown
            0x4D => Some(67), // ArrowRight
            _ => None,
        };
    }
    match make_code {
        // Row 0 (Esc, 1..0, -, =, Backspace)
        0x01 => Some(0),  // Escape
        0x02 => Some(1),  // Digit1
        0x03 => Some(2),  // Digit2
        0x04 => Some(3),  // Digit3
        0x05 => Some(4),  // Digit4
        0x06 => Some(5),  // Digit5
        0x07 => Some(6),  // Digit6
        0x08 => Some(7),  // Digit7
        0x09 => Some(8),  // Digit8
        0x0A => Some(9),  // Digit9
        0x0B => Some(10), // Digit0
        0x0C => Some(11), // Minus
        0x0D => Some(12), // Equal
        0x0E => Some(13), // Backspace
        // Row 1 (Tab, Q..P, [, ], \)
        0x0F => Some(15), // Tab
        0x10 => Some(16), // KeyQ
        0x11 => Some(17), // KeyW
        0x12 => Some(18), // KeyE
        0x13 => Some(19), // KeyR
        0x14 => Some(20), // KeyT
        0x15 => Some(21), // KeyY
        0x16 => Some(22), // KeyU
        0x17 => Some(23), // KeyI
        0x18 => Some(24), // KeyO
        0x19 => Some(25), // KeyP
        0x1A => Some(26), // BracketLeft
        0x1B => Some(27), // BracketRight
        0x2B => Some(28), // Backslash
        // Row 2 (CapsLock, A..L, ;, ', Enter)
        0x3A => Some(30), // CapsLock
        0x1E => Some(31), // KeyA
        0x1F => Some(32), // KeyS
        0x20 => Some(33), // KeyD
        0x21 => Some(34), // KeyF
        0x22 => Some(35), // KeyG
        0x23 => Some(36), // KeyH
        0x24 => Some(37), // KeyJ
        0x25 => Some(38), // KeyK
        0x26 => Some(39), // KeyL
        0x27 => Some(40), // Semicolon
        0x28 => Some(41), // Quote
        0x1C => Some(42), // Enter
        // Row 3 (ShiftL, Z../, ShiftR)
        0x2A => Some(44), // ShiftLeft
        0x2C => Some(45), // KeyZ
        0x2D => Some(46), // KeyX
        0x2E => Some(47), // KeyC
        0x2F => Some(48), // KeyV
        0x30 => Some(49), // KeyB
        0x31 => Some(50), // KeyN
        0x32 => Some(51), // KeyM
        0x33 => Some(52), // Comma
        0x34 => Some(53), // Period
        0x35 => Some(54), // Slash
        0x36 => Some(55), // ShiftRight
        // Row 4 (CtrlL, AltL, Space)
        0x1D => Some(58), // ControlLeft
        0x38 => Some(60), // AltLeft
        0x39 => Some(61), // Space
        _ => None,
    }
}

/// Spawns a non-blocking, anti-cheat-safe Windows Raw Input (RIDEV_INPUTSINK) listener thread.
/// Does NOT hook or intercept keystrokes (0ms input latency), works in all games & when hidden to tray.
#[cfg(windows)]
pub fn spawn_global_raw_input_listener(queue: Arc<Mutex<Vec<usize>>>) {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use std::sync::OnceLock;
    use windows_sys::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::UI::Input::{
        GetRawInputData, RegisterRawInputDevices, HRAWINPUT, RAWINPUT, RAWINPUTDEVICE,
        RAWINPUTHEADER, RIDEV_INPUTSINK, RID_INPUT, RIM_TYPEKEYBOARD,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, GetMessageW, RegisterClassW,
        HWND_MESSAGE, MSG, RI_KEY_BREAK, RI_KEY_E0, WM_INPUT, WNDCLASSW,
    };

    static GLOBAL_Q: OnceLock<Arc<Mutex<Vec<usize>>>> = OnceLock::new();
    let _ = GLOBAL_Q.set(queue);

    unsafe extern "system" fn wnd_proc(
        hwnd: HWND,
        msg: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        if msg == WM_INPUT {
            let mut size: u32 = 0;
            let header_size = std::mem::size_of::<RAWINPUTHEADER>() as u32;
            GetRawInputData(
                lparam as HRAWINPUT,
                RID_INPUT,
                std::ptr::null_mut(),
                &mut size,
                header_size,
            );
            if size > 0 && size <= 128 {
                let mut buf = [0u8; 128];
                let got = GetRawInputData(
                    lparam as HRAWINPUT,
                    RID_INPUT,
                    buf.as_mut_ptr() as *mut _,
                    &mut size,
                    header_size,
                );
                if got == size {
                    let raw = &*(buf.as_ptr() as *const RAWINPUT);
                    if raw.header.dwType == RIM_TYPEKEYBOARD {
                        let kb = raw.data.keyboard;
                        let is_break = (kb.Flags as u32 & RI_KEY_BREAK) != 0;
                        if !is_break {
                            let is_e0 = (kb.Flags as u32 & RI_KEY_E0) != 0;
                            if let Some(key_idx) = scan_code_to_hero68_index(kb.MakeCode, is_e0) {
                                if let Some(q) = GLOBAL_Q.get() {
                                    if let Ok(mut guard) = q.try_lock() {
                                        if guard.len() < 64 {
                                            guard.push(key_idx);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            return 0;
        }
        DefWindowProcW(hwnd, msg, wparam, lparam)
    }

    std::thread::Builder::new()
        .name("h68air-rawinput".into())
        .spawn(move || unsafe {
            let class_name: Vec<u16> = OsStr::new("H68AirRawInputSink")
                .encode_wide()
                .chain(std::iter::once(0))
                .collect();
            let hinstance = GetModuleHandleW(std::ptr::null());
            let wc = WNDCLASSW {
                style: 0,
                lpfnWndProc: Some(wnd_proc),
                cbClsExtra: 0,
                cbWndExtra: 0,
                hInstance: hinstance,
                hIcon: std::ptr::null_mut(),
                hCursor: std::ptr::null_mut(),
                hbrBackground: std::ptr::null_mut(),
                lpszMenuName: std::ptr::null(),
                lpszClassName: class_name.as_ptr(),
            };
            RegisterClassW(&wc);

            let hwnd = CreateWindowExW(
                0,
                class_name.as_ptr(),
                class_name.as_ptr(),
                0,
                0,
                0,
                0,
                0,
                HWND_MESSAGE,
                std::ptr::null_mut(),
                hinstance,
                std::ptr::null(),
            );
            if hwnd.is_null() {
                return;
            }

            let rid = RAWINPUTDEVICE {
                usUsagePage: 0x01, // Generic Desktop
                usUsage: 0x06,     // Keyboard
                dwFlags: RIDEV_INPUTSINK,
                hwndTarget: hwnd,
            };
            RegisterRawInputDevices(&rid, 1, std::mem::size_of::<RAWINPUTDEVICE>() as u32);

            let mut msg: MSG = std::mem::zeroed();
            while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                DispatchMessageW(&msg);
            }
        })
        .ok();
}

#[cfg(not(windows))]
pub fn spawn_global_raw_input_listener(_queue: Arc<Mutex<Vec<usize>>>) {}
