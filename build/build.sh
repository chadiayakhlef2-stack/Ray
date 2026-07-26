#!/bin/bash

# SimpleOS Build Script

set -e

echo "================================"
echo "SimpleOS Build System"
echo "================================"
echo ""

echo "[1/5] Assembling bootloader..."
nasm -f bin -o boot/bootloader.bin ../boot/bootloader.asm
echo "[✓] Bootloader assembled"

echo "[2/5] Assembling kernel..."
nasm -f elf32 -o kernel/kernel.o ../kernel/kernel.asm
echo "[✓] Kernel assembled"

echo "[3/5] Compiling C code..."
gcc -m32 -ffreestanding -fno-pie -Wall -c -o kernel/graphics.o ../kernel/graphics.c
gcc -m32 -ffreestanding -fno-pie -Wall -c -o kernel/main.o ../kernel/main.c
echo "[✓] C code compiled"

echo "[4/5] Linking kernel..."
ld -m elf_i386 -T linker.ld -o kernel/kernel.elf kernel/kernel.o kernel/graphics.o kernel/main.o
objcopy -O binary kernel/kernel.elf kernel/kernel.bin
echo "[✓] Kernel linked"

echo "[5/5] Creating ISO image..."
mkdir -p iso_root
cp boot/bootloader.bin iso_root/
cp kernel/kernel.bin iso_root/
grub-mkrescue -o simpleos.iso iso_root/ 2>/dev/null || {
    echo "Warning: grub-mkrescue not found, attempting alternative method..."
    xorrisofs -o simpleos.iso -b bootloader.bin iso_root/
}
echo "[✓] ISO image created"

echo ""
echo "================================"
echo "Build Complete!"
echo "ISO Image: simpleos.iso"
echo "Size: $(du -h simpleos.iso | cut -f1)"
echo "================================"
echo ""
echo "To run in VirtualBox:"
echo "  VBoxManage createvm --name SimpleOS --ostype Other --register"
echo "  VBoxManage modifyvm SimpleOS --memory 256 --cpus 1"
echo "  VBoxManage storageattach SimpleOS --storagectl IDE --port 0 --device 0 --type dvddrive --medium simpleos.iso"
echo "  VirtualBox --startvm SimpleOS"
echo ""
echo "To run in QEMU:"
echo "  qemu-system-i386 -cdrom simpleos.iso -m 256M"
