#include "graphics.h"

// VGA memory address
volatile unsigned char *video_memory = (unsigned char *)0xA0000;

// Screen dimensions
#define SCREEN_WIDTH 640
#define SCREEN_HEIGHT 480
#define BYTES_PER_PIXEL 1

// Color palette
struct Color {
    unsigned char r;
    unsigned char g;
    unsigned char b;
};

// VGA 16-color palette
struct Color palette[16] = {
    {0, 0, 0},           // Black
    {0, 0, 170},         // Blue
    {0, 170, 0},         // Green
    {0, 170, 170},       // Cyan
    {170, 0, 0},         // Red
    {170, 0, 170},       // Magenta
    {170, 85, 0},        // Brown
    {170, 170, 170},     // Light Gray
    {85, 85, 85},        // Dark Gray
    {85, 85, 255},       // Light Blue
    {85, 255, 85},       // Light Green
    {85, 255, 255},      // Light Cyan
    {255, 85, 85},       // Light Red
    {255, 85, 255},      // Light Magenta
    {255, 255, 85},      // Yellow
    {255, 255, 255}      // White
};

void clear_screen(unsigned char color) {
    for (int i = 0; i < SCREEN_WIDTH * SCREEN_HEIGHT; i++) {
        video_memory[i] = color;
    }
}

void draw_pixel(int x, int y, unsigned char color) {
    if (x >= 0 && x < SCREEN_WIDTH && y >= 0 && y < SCREEN_HEIGHT) {
        video_memory[y * SCREEN_WIDTH + x] = color;
    }
}

void draw_rectangle(int x, int y, int width, int height, unsigned char color) {
    for (int i = 0; i < height; i++) {
        for (int j = 0; j < width; j++) {
            draw_pixel(x + j, y + i, color);
        }
    }
}

void draw_line(int x1, int y1, int x2, int y2, unsigned char color) {
    int dx = x2 - x1;
    int dy = y2 - y1;
    int steps = (dx > dy) ? dx : dy;
    
    if (steps == 0) {
        draw_pixel(x1, y1, color);
        return;
    }
    
    float x_inc = (float)dx / steps;
    float y_inc = (float)dy / steps;
    float x = x1, y = y1;
    
    for (int i = 0; i <= steps; i++) {
        draw_pixel((int)x, (int)y, color);
        x += x_inc;
        y += y_inc;
    }
}

void draw_circle(int cx, int cy, int radius, unsigned char color) {
    int x = radius;
    int y = 0;
    int p = 1 - radius;
    
    while (x >= y) {
        draw_pixel(cx + x, cy + y, color);
        draw_pixel(cx - x, cy + y, color);
        draw_pixel(cx + x, cy - y, color);
        draw_pixel(cx - x, cy - y, color);
        draw_pixel(cx + y, cy + x, color);
        draw_pixel(cx - y, cy + x, color);
        draw_pixel(cx + y, cy - x, color);
        draw_pixel(cx - y, cy - x, color);
        
        if (p < 0) {
            p = p + 2 * y + 3;
        } else {
            p = p + 2 * (y - x) + 5;
            x--;
        }
        y++;
    }
}

void draw_window(int x, int y, int width, int height, const char *title) {
    // Draw window border
    draw_rectangle(x, y, width, height, 7);
    draw_rectangle(x + 1, y + 1, width - 2, height - 2, 15);
    
    // Draw title bar
    draw_rectangle(x + 1, y + 1, width - 2, 20, 1);
}

void draw_button(int x, int y, int width, int height, const char *label) {
    // Draw button background
    draw_rectangle(x, y, width, height, 7);
    draw_rectangle(x + 1, y + 1, width - 2, height - 2, 15);
}

void draw_desktop() {
    // Draw wallpaper (gradient blue)
    for (int y = 0; y < SCREEN_HEIGHT; y++) {
        unsigned char color = (y / 30) % 4 + 1;
        for (int x = 0; x < SCREEN_WIDTH; x++) {
            draw_pixel(x, y, color);
        }
    }
    
    // Draw taskbar
    draw_rectangle(0, SCREEN_HEIGHT - 20, SCREEN_WIDTH, 20, 7);
    
    // Draw start button
    draw_button(5, SCREEN_HEIGHT - 18, 50, 16, "Start");
}