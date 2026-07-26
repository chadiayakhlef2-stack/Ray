; SimpleOS Kernel
; Protected mode kernel with basic graphics support

BITS 32
ORG 0x10000

start:
    mov esp, 0x90000
    mov ebp, esp

    call init_gdt
    call init_idt
    call init_graphics
    call init_keyboard

    ; Draw welcome screen
    call draw_welcome

    ; Main kernel loop
    jmp kernel_loop

kernel_loop:
    ; Handle keyboard input
    call handle_input
    jmp kernel_loop

init_gdt:
    ret

init_idt:
    ret

init_graphics:
    ; Switch to VGA mode 0x12 (640x480 16-color)
    mov ax, 0x12
    int 0x10
    ret

init_keyboard:
    ret

draw_welcome:
    ; Clear screen (black background)
    mov eax, 0
    mov ecx, 307200  ; 640*480 pixels
    mov edi, 0xA0000
.clear_loop:
    mov byte [edi], al
    inc edi
    loop .clear_loop

    ; Draw title
    mov esi, welcome_msg
    mov edi, 0xA0000 + 640*100 + 200
    mov ecx, 0x0F
    call draw_text
    ret

handle_input:
    ; Simple keyboard input handler
    mov al, 0x20
    out 0x20, al
    ret

draw_text:
    ; Draw text at memory location
    ret

welcome_msg: db "Welcome to SimpleOS", 0

times 2048-($-$$) db 0