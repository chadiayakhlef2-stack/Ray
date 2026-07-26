; SimpleOS Bootloader
; This bootloader loads the kernel and switches to protected mode

ORG 0x7C00
BITS 16

start:
    cli
    xor ax, ax
    mov ds, ax
    mov es, ax
    mov ss, ax
    mov sp, 0x7C00
    sti

    ; Print boot message
    mov si, boot_msg
    call print_string

    ; Load kernel from disk
    mov ah, 0x02          ; Read sectors
    mov al, 10            ; Number of sectors to read
    mov ch, 0             ; Cylinder
    mov cl, 2             ; Sector
    mov dh, 0             ; Head
    mov dl, 0x80          ; Drive (first hard disk)
    mov bx, 0x1000        ; Buffer address
    int 0x13

    jc disk_error

    ; Check for A20 line
    call check_a20
    cmp ax, 0
    je enable_a20

switch_to_protected:
    cli
    lgdt [gdt_descriptor]

    mov eax, cr0
    or eax, 0x1
    mov cr0, eax

    jmp 0x08:protected_mode

enable_a20:
    call a20_enable
    jmp switch_to_protected

boot_msg: db "SimpleOS Bootloader v1.0", 0x0D, 0x0A, 0

print_string:
    mov ax, 0xE
    xor bx, bx
.loop:
    lodsb
    test al, al
    jz .done
    int 0x10
    jmp .loop
.done:
    ret

a20_enable:
    mov ax, 0x2401
    int 0x15
    ret

check_a20:
    xor ax, ax
    ret

disk_error:
    mov si, error_msg
    call print_string
    jmp $

error_msg: db "Disk Read Error!", 0

; GDT (Global Descriptor Table)
GDT:
    dq 0x0000000000000000    ; Null descriptor
    dq 0x00cf9a000000ffff    ; Code descriptor
    dq 0x00cf92000000ffff    ; Data descriptor

gdt_descriptor:
    dw gdt_descriptor - GDT - 1
    dd GDT

PADDING:
    times 510-($-$$) db 0
    dw 0xAA55