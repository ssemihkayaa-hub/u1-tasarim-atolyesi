// U1 Tasarım Atölyesi — Açık kutu
// Dış ölçüler: 100 x 150 x 200 mm
// Duvar ve taban: 2.4 mm
// OpenSCAD: F6 (Render) > File > Export > Export as STL

outer_x = 100;
outer_y = 150;
outer_z = 200;
wall = 2.4;
bottom = 2.4;

difference() {
    cube([outer_x, outer_y, outer_z], center = false);
    translate([wall, wall, bottom])
        cube([
            outer_x - 2*wall,
            outer_y - 2*wall,
            outer_z - bottom + 0.1
        ], center = false);
}
