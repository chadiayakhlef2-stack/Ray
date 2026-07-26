#ifndef GRAPHICS_H
#define GRAPHICS_H

void clear_screen(unsigned char color);
void draw_pixel(int x, int y, unsigned char color);
void draw_rectangle(int x, int y, int width, int height, unsigned char color);
void draw_line(int x1, int y1, int x2, int y2, unsigned char color);
void draw_circle(int cx, int cy, int radius, unsigned char color);
void draw_window(int x, int y, int width, int height, const char *title);
void draw_button(int x, int y, int width, int height, const char *label);
void draw_desktop();

#endif