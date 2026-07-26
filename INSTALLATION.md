# SimpleOS Installation and Setup Guide

## Quick Start

### 1. Clone or Download the Repository

```bash
git clone https://github.com/chadiayakhlef2-stack/Ray.git
cd Ray
git checkout simple-os
```

### 2. Install Dependencies

#### Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install -y nasm gcc-multilib binutils xorriso grub-common qemu-system-x86
```

#### Fedora/RHEL/CentOS
```bash
sudo dnf install -y nasm gcc glibc-devel.i686 binutils xorriso grub2-common qemu-system-x86
```

#### Arch Linux
```bash
sudo pacman -S nasm gcc binutils xorriso grub qemu-system-x86
```

#### macOS (with Homebrew)
```bash
brew install nasm binutils xorriso qemu
```

### 3. Build the ISO

```bash
cd build
chmod +x build.sh
./build.sh
```

The build script will create `simpleos.iso` in the build directory.

## Running the OS

### Option 1: QEMU (Easiest)

```bash
cd build
qemu-system-i386 -cdrom simpleos.iso -m 256M
```

Press `Ctrl+Alt+G` to exit mouse grab, `Ctrl+Alt+Q` to quit.

### Option 2: VirtualBox

#### Via GUI
1. Open VirtualBox
2. Click "New" to create a new machine
3. Name: "SimpleOS"
4. Machine Folder: (default)
5. ISO Image: Select `build/simpleos.iso`
6. Type: Other
7. Version: Other/Unknown
8. Memory: 256 MB
9. Create virtual hard disk: No
10. Start the VM

#### Via Command Line
```bash
VBoxManage createvm --name SimpleOS --ostype Other --register
VBoxManage modifyvm SimpleOS --memory 256 --cpus 1 --vram 16
VBoxManage storagectl SimpleOS --name IDE --add ide
VBoxManage storageattach SimpleOS --storagectl IDE --port 0 --device 0 --type dvddrive --medium $(pwd)/build/simpleos.iso
VirtualBox --startvm SimpleOS
```

### Option 3: VMware

1. Create a new virtual machine
   - Custom configuration
   - Hardware: Typically 2
   - OS: Other → Linux
   - Virtual disk: 1 GB minimum
   - Memory: 256 MB
   - CPU: 1 core
   - Network: NAT

2. Mount the ISO as CD/DVD drive
3. Boot the VM

### Option 4: Hyper-V (Windows)

```powershell
New-VM -Name SimpleOS -MemoryStartupBytes 256MB -NewVHDPath "C:\VMs\SimpleOS.vhdx" -NewVHDSizeBytes 1GB -Path "C:\VMs" -Generation 1

Set-VMDvdDrive -VMName SimpleOS -Path "C:\path\to\simpleos.iso"

Start-VM -Name SimpleOS
```

## Troubleshooting

### Build Fails with "nasm: command not found"

Install NASM:
```bash
# Ubuntu/Debian
sudo apt-get install nasm

# Fedora/RHEL
sudo dnf install nasm

# macOS
brew install nasm
```

### Build Fails with "gcc: command not found"

Install GCC for 32-bit:
```bash
# Ubuntu/Debian
sudo apt-get install gcc-multilib

# Fedora/RHEL
sudo dnf install gcc glibc-devel.i686
```

### QEMU is not installed

```bash
# Ubuntu/Debian
sudo apt-get install qemu-system-x86

# Fedora/RHEL
sudo dnf install qemu-system-x86

# macOS
brew install qemu
```

### ISO won't boot

1. Ensure your VM has at least 256 MB RAM
2. Set boot order to CD/DVD first
3. Disable Secure Boot in BIOS/firmware settings
4. Try different emulator (QEMU, VirtualBox, etc.)

### Graphics mode not working

The OS boots but shows black screen:
1. Ensure VGA support is enabled in VM
2. Allocate at least 16 MB VRAM
3. Use an older VM hardware generation if available

### Kernel doesn't load

1. Check build output for errors
2. Verify ISO was created: `ls -lh build/simpleos.iso`
3. Rebuild: `cd build && ./build.sh clean && ./build.sh`

## Performance Tips

1. **Allocate sufficient memory**: 512 MB or more for smooth operation
2. **Use KVM acceleration** (Linux): `-accel kvm` in QEMU
3. **Enable 3D acceleration** in VirtualBox if supported
4. **Use SSD storage** for VM files

## Next Steps

1. Read `README.md` for architecture details
2. Explore the source code in `kernel/` and `boot/`
3. Try modifying graphics functions in `kernel/graphics.c`
4. Implement new features
5. Build and test your changes

## Getting Help

- Check the GitHub Issues page
- Review OSDev.org tutorials
- Search for x86 assembly documentation
- Ask in OS development communities

## License

MIT License - Feel free to use, modify, and distribute
