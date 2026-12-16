// Host-only sample data for cerary's jcw::View. Indices follow src/render.cpp.
#include "jcw_draw.hpp"
#include "jcw_png.hpp"
#include <initializer_list>
#include <cmath>
#include <cstdio>

static unsigned char pixels[jcw::width * jcw::height * 4], png[jcw::maxPng];

int main() {
    jcw::View view = {};
    auto set = [&](int id, double value) {
        view.v[id] = value;
        view.ok[id] = true;
    };
    // Coolant, oil, pedal, brake, gear, shift, torque, power, G and peaks.
    const double sport[] = {92,104,43,0,9,0,188,58,0.18,0.08,
                            0.44,0.35,0.38,0.41,96,111,83,0.6,270,125};
    for (int i=0; i<20; ++i) set(i,sport[i]);
    set(46,2950); set(47,5300);
    // Fuel, range, consumption, trip distance, duration, speed.
    set(20,29); set(21,350); set(22,8.2); set(23,2.46); set(24,6.5);
    set(26,30); set(27,28); set(28,90);
    for (int i=0; i<30; ++i) {
        view.historyOk[i] = true;
        view.history[i] = 8 + 3*std::sin(i*.7) + 2*std::cos(i*1.7);
    }
    // Fictional performance results, then vehicle status.
    set(30,6.9); set(31,6.7); set(32,3.8); set(33,4.6);
    set(34,36); set(35,15.3); set(36,3); set(37,120);
    set(38,16); set(39,18); set(40,22); set(41,6); set(42,86);
    set(43,2); set(44,8.2); set(45,64);
    jcw::Encoder encoder;
    for (int screen : {0,2,3,4}) {
        jcw::draw(screen,view,pixels);
        const unsigned size = encoder.encode(pixels,png);
        char name[32];
        std::snprintf(name,sizeof name,"%d.png",screen);
        FILE* file = std::fopen(name,"wb");
        if (!file || !size || std::fwrite(png,1,size,file)!=size || std::fclose(file)) return 1;
    }
    jcw::releaseCache();
}
