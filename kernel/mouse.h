#ifndef MOUSE_H
#define MOUSE_H

struct MouseState {
    int x;
    int y;
    int button_left;
    int button_right;
};

void init_mouse();
struct MouseState mouse_get_state();
void mouse_interrupt_handler();

#endif