# SimpleOS - Minimal Graphical Operating System

## Overview

SimpleOS is a minimal, bootable operating system with a simple graphical user interface (GUI). It's designed to run on x86 architecture and can be executed in a virtual machine without any dependency on Linux or other operating systems.

## Features

- **Bootable ISO Image**: Self-contained bootable disk image
- **Protected Mode**: Full 32-bit protected mode operation
- **Graphics Support**: VGA 640x480 16-color graphics mode
- **Simple GUI**: Desktop, windows, buttons, and basic controls
- **Keyboard & Mouse Support**: Basic input handling
- **Minimal Kernel**: Small and efficient core operating system

## Architecture

### Components

1. **Bootloader** (`boot/bootloader.asm`)
   - BIOS-based x86 bootloader
   - Switches CPU from real mode to protected mode
   - Loads kernel from disk
   - Enables A20 line for >1MB memory access

2. **Kernel** (`kernel/kernel.asm`)
   - Protected mode kernel initialization
   - GDT and IDT setup
   - Graphics and input device initialization

3. **Graphics Library** (`kernel/graphics.c`)
   - VGA video memory management
   - Drawing primitives (pixels, lines, rectangles, circles)
   - Window and button rendering
   - Desktop environment

4. **Main Program** (`kernel/main.c`)
   - System initialization
   - Event loop
   - Input handling

## Building

### Prerequisites

On Ubuntu/Debian:
```bash
sudo apt-get install nasm gcc-multilib binutils xorriso grub-common
```

On Fedora/RHEL:
```bash
sudo dnf install nasm gcc glibc-devel.i686 xorriso grub2-common
```

On macOS:
```bash
brew install nasm binutils xorriso
# Also install gcc-multilib if needed
```

### Build Steps

```bash
cd build
chmod +x build.sh
./build.sh
```

This will generate `simpleos.iso` in the build directory.

## Running

### Using QEMU

```bash
qemu-system-i386 -cdrom build/simpleos.iso -m 256M
```

### Using VirtualBox

1. Create a new VM:
   ```bash
   VBoxManage createvm --name SimpleOS --ostype Other --register
   VBoxManage modifyvm SimpleOS --memory 256 --cpus 1 --vram 16 --boot1 dvd
   VBoxManage storagectl SimpleOS --name IDE --add ide
   VBoxManage storageattach SimpleOS --storagectl IDE --port 0 --device 0 --type dvddrive --medium build/simpleos.iso
   ```

2. Start the VM:
   ```bash
   VirtualBox --startvm SimpleOS
   ```

### Using VMware

1. Create a new virtual machine with:
   - OS: Other / Generic
   - RAM: 256 MB
   - CPU: 1 core
   - Disk: Not needed (ISO only)

2. Mount `build/simpleos.iso` as the CD/DVD drive

3. Boot and start the VM

## File Structure

```
.
├── boot/
│   └── bootloader.asm          # x86 bootloader
├── kernel/
│   ├── kernel.asm              # Protected mode kernel
│   ├── graphics.c              # Graphics library
│   ├── graphics.h              # Graphics headers
│   ├── main.c                  # Main kernel program
│   ├── keyboard.h              # Keyboard driver
│   └── mouse.h                 # Mouse driver
├── build/
│   ├── Makefile                # Build configuration
│   ├── linker.ld               # Linker script
│   └── build.sh                # Build script
└── README.md                   # This file
```

## Technical Details

### Memory Layout

- `0x00000 - 0x00FFF`: Bootloader stack
- `0x07C00 - 0x07DFF`: Bootloader (512 bytes)
- `0x10000 - 0x90000`: Kernel
- `0x90000 - 0xA0000`: Kernel stack
- `0xA0000 - 0xBFFFF`: VGA video memory (320KB)
- `0xC0000 - 0xFFFFF`: BIOS ROM

### Graphics Mode

- **Mode**: VGA 0x12 (640×480, 16 colors)
- **Color Depth**: 4 bits per pixel
- **Video Memory**: 0xA0000 (320 KB)
- **Resolution**: 640 × 480 pixels

### Protected Mode

- **Segment Size**: 4 GB
- **Page Size**: 4 KB (when paging enabled)
- **Privilege Levels**: Ring 0 (kernel mode only)

## Development

### Adding New Features

1. **Graphics Functions**: Edit `kernel/graphics.c`
2. **System Calls**: Add to `kernel/main.c`
3. **Drivers**: Create new files in `kernel/`
4. **Build**: Run `./build/build.sh`

### Debugging

Use QEMU with debugging options:
```bash
qemu-system-i386 -cdrom build/simpleos.iso -m 256M -d int,guest_errors -D debug.log
```

Or use GDB:
```bash
qemu-system-i386 -cdrom build/simpleos.iso -m 256M -s -S &
gdb -ex "target remote :1234" -ex "file build/kernel/kernel.elf"
```

## Limitations

- Single-task environment (no multitasking)
- No virtual memory
- No file system
- Basic graphics only (no acceleration)
- Limited to x86 32-bit architecture
- No networking
- No sound

## Future Enhancements

- [ ] FAT32 file system support
- [ ] Multitasking support
- [ ] Virtual memory management
- [ ] Device drivers (AHCI, USB)
- [ ] Network stack (TCP/IP)
- [ ] Shell/Command interpreter
- [ ] Text editor
- [ ] Games

## License

This project is open source and available under the MIT License.

## Contributing

Feel free to fork, modify, and extend SimpleOS for your own purposes.

## References

- [OSDev.org](https://wiki.osdev.org/)
- [x86 Assembly Guide](https://www.cs.virginia.edu/~evans/cs216/guides/x86.html)
- [Intel x86 Architecture Manual](https://www.intel.com/)
- [GRUB Bootloader Documentation](https://www.gnu.org/software/grub/)

## Contact

For questions or suggestions, please open an issue on GitHub.
