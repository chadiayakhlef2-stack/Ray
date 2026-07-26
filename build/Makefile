.PHONY: all clean iso

AS = nasm
CC = gcc
LD = ld
CFLAGS = -m32 -ffreestanding -fno-pie -Wall -Wextra
LDFLAGS = -m elf_i386 -T linker.ld
ISOCFLAGS = -o simpleos.iso -b boot/bootloader.bin -no-emul-boot -boot-load-size 4 -boot-info-table

all: simpleos.iso

boot/bootloader.bin: ../boot/bootloader.asm
	$(AS) -f bin -o boot/bootloader.bin ../boot/bootloader.asm

kernel/kernel.bin: ../kernel/kernel.asm
	$(AS) -f elf32 -o kernel/kernel.o ../kernel/kernel.asm

kernel/graphics.o: ../kernel/graphics.c ../kernel/graphics.h
	$(CC) $(CFLAGS) -c -o kernel/graphics.o ../kernel/graphics.c

kernel/main.o: ../kernel/main.c
	$(CC) $(CFLAGS) -c -o kernel/main.o ../kernel/main.c

kernel/kernel.elf: kernel/kernel.o kernel/graphics.o kernel/main.o linker.ld
	$(LD) $(LDFLAGS) -o kernel/kernel.elf kernel/kernel.o kernel/graphics.o kernel/main.o

kernel/kernel.bin: kernel/kernel.elf
	objcopy -O binary kernel/kernel.elf kernel/kernel.bin

simpleos.iso: boot/bootloader.bin kernel/kernel.bin
	mkdir -p iso_root
	cp boot/bootloader.bin iso_root/
	cp kernel/kernel.bin iso_root/
	@echo "Creating ISO image..."
	grub-mkrescue -o simpleos.iso iso_root/ 2>/dev/null || xorrisofs $(ISOFLAGS)

clean:
	rm -f boot/*.bin kernel/*.o kernel/*.elf kernel/*.bin
	rm -f simpleos.iso
	rm -rf iso_root