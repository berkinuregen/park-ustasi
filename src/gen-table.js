// tools/uret.mjs üretir: bölüm → [salt, par, harita sürümü]. Elle düzenleme.
export default {
  11: [0, 19, 1], // campsite vites:0
  12: [0, 14, 1], // roundabout vites:1
  13: [0, 19, 1], // row vites:0
  14: [0, 14, 1], // circle vites:0
  15: [3, 29, 1], // angled vites:1
  16: [1, 28, 1], // zigzag vites:0
  17: [1, 30, 1], // ferry vites:1
  18: [0, 11, 1], // campsite vites:0
  19: [1, 13, 1], // roundabout vites:1
  20: [2, 19, 1], // row vites:0
  21: [0, 13, 1], // driveway vites:0
  22: [2, 24, 1], // circle vites:1
  23: [0, 28, 1], // zigzag vites:0
  24: [0, 27, 1], // deadend vites:1
  25: [0, 12, 1], // courtyard vites:0
  26: [0, 17, 1], // farmyard vites:2
  27: [0, 19, 1], // campsite vites:0
  28: [0, 13, 1], // driveway vites:0
  29: [0, 26, 1], // circle vites:0
  30: [0, 28, 1], // zigzag vites:0
  31: [3, 13, 1], // angled vites:1
  32: [0, 21, 1], // courtyard vites:0
  33: [0, 15, 1], // crossroads vites:0
  34: [0, 19, 1], // deadend vites:1
  35: [0, 11, 1], // driveway vites:0
  36: [0, 30, 1], // roundabout vites:2
  37: [0, 17, 1], // circle vites:0
  38: [1, 18, 1], // campsite vites:1
  39: [0, 20, 1], // courtyard vites:0
  40: [0, 13, 1], // crossroads vites:1
  41: [7, 26, 1], // ferry vites:0
  42: [0, 15, 1], // loading vites:0
  43: [0, 52, 1], // maze vites:2
  44: [0, 13, 1], // alley vites:0
  45: [0, 35, 1], // spiral vites:0
  46: [0, 32, 1], // containers vites:0
  47: [0, 28, 1], // zigzag vites:0
  48: [0, 24, 1], // ferry vites:1
  49: [0, 15, 1], // loading vites:0
  50: [0, 24, 1], // maze vites:0
  51: [0, 15, 1], // column vites:0
  52: [0, 10, 1], // roundabout vites:0
  53: [0, 20, 1], // courtyard vites:1
  54: [0, 12, 1], // deadend vites:0
  55: [0, 35, 1], // campsite vites:2
  56: [0, 32, 1], // zigzag vites:0
  57: [0, 19, 1], // driveway vites:3
  58: [1, 12, 1], // column vites:0 eksik:10
  59: [0, 14, 1], // circle vites:1
  60: [0, 23, 1], // courtyard vites:1
  61: [0, 25, 1], // containers vites:0 eksik:10
  62: [5, 34, 1], // spiral vites:1
  63: [0, 17, 1], // barrels vites:1
  64: [0, 16, 1], // farmyard vites:2
  65: [0, 28, 1], // maze vites:1
  66: [0, 17, 1], // loading vites:1
  67: [0, 37, 1], // courtyard vites:2
  68: [3, 15, 1], // containers vites:1
  69: [0, 31, 1], // spiral vites:1
  70: [2, 28, 1], // barrels vites:1
  71: [1, 12, 1], // mixed vites:2
  72: [0, 26, 1], // station vites:2
  73: [0, 15, 1], // farmyard vites:1
  74: [0, 35, 1], // row vites:1
  75: [1, 35, 1], // zigzag vites:2
  76: [7, 15, 1], // circle vites:1
  77: [0, 28, 1], // barrels vites:1
  78: [6, 10, 1], // mixed vites:1
  79: [0, 25, 1], // station vites:2
  80: [0, 14, 1], // farmyard vites:1
  81: [0, 15, 1], // apron vites:1
  82: [0, 27, 1], // garage vites:2
  83: [0, 15, 1], // loading vites:1
  84: [1, 22, 1], // roundabout vites:1
  85: [2, 26, 1], // maze vites:1
  86: [0, 92, 1], // spiral vites:2
  87: [0, 15, 1], // row vites:1
  88: [0, 14, 1], // apron vites:1
  89: [0, 30, 1], // garage vites:1
  90: [0, 14, 1], // loading vites:1
  91: [3, 14, 1], // parallel vites:1
  92: [0, 10, 1], // column vites:0 eksik:10
  93: [0, 34, 1], // station vites:2
  94: [0, 10, 1], // crossroads vites:1
  95: [1, 30, 1], // spiral vites:1
  96: [0, 21, 1], // garage vites:1
  97: [0, 14, 1], // roundabout vites:1
  98: [1, 11, 1], // parallel vites:1
  99: [0, 12, 1], // column vites:0 eksik:10
  100: [2, 14, 1], // station vites:1
  101: [0, 21, 1], // angled vites:2
  102: [0, 13, 1], // ferry vites:1
  103: [1, 31, 1], // row vites:1
  104: [0, 13, 1], // campsite vites:1
  105: [1, 10, 1], // parallel vites:1
  106: [0, 12, 1], // circle vites:0 eksik:10
  107: [0, 13, 1], // roundabout vites:1
  108: [0, 28, 1], // angled vites:1
  109: [2, 14, 1], // ferry vites:1
  110: [0, 50, 1], // row vites:2
  111: [0, 14, 1], // mixed vites:2
  112: [7, 14, 1], // alley vites:1
  113: [0, 10, 1], // garage vites:0 eksik:10
  114: [1, 14, 1], // column vites:1
  115: [0, 27, 1], // angled vites:3
  116: [1, 10, 1], // parallel vites:1
  117: [0, 45, 1], // station vites:2
  118: [1, 13, 1], // crossroads vites:1
  119: [3, 12, 1], // alley vites:1
  120: [2, 30, 2], // garage vites:2
  121: [0, 12, 1], // driveway vites:1
  122: [0, 30, 1], // deadend vites:2
  123: [0, 32, 1], // zigzag vites:1
  124: [1, 32, 2], // courtyard vites:1
  125: [4, 13, 1], // column vites:1
  126: [0, 13, 1], // circle vites:1
  127: [2, 20, 1], // roundabout vites:2
  128: [0, 13, 1], // driveway vites:1
  129: [0, 32, 1], // deadend vites:2
  130: [7, 29, 1], // zigzag vites:2
  131: [2, 12, 1], // farmyard vites:1
  132: [1, 32, 1], // courtyard vites:1
  133: [2, 16, 1], // campsite vites:1
  134: [0, 20, 1], // circle vites:1
  135: [0, 13, 1], // driveway vites:1
  136: [1, 29, 1], // deadend vites:2
  137: [6, 30, 1], // zigzag vites:2
  138: [0, 15, 2], // farmyard vites:1
  139: [1, 19, 1], // courtyard vites:1
  140: [5, 10, 2], // campsite vites:2
  141: [0, 27, 1], // garage vites:2
  142: [0, 11, 1], // parallel vites:1
  143: [9, 11, 1], // crossroads vites:1
  144: [0, 12, 1], // station vites:0 eksik:10
  145: [0, 30, 1], // maze vites:2
  146: [1, 18, 1], // column vites:1
  147: [2, 26, 1], // spiral vites:2
  148: [0, 33, 1], // garage vites:1
  149: [0, 11, 1], // parallel vites:1
  150: [0, 8, 1], // crossroads vites:1 eksik:10
  151: [2, 22, 1], // alley vites:2
  152: [0, 13, 1], // containers vites:1
  153: [2, 23, 1], // ferry vites:1
  154: [0, 14, 1], // loading vites:1
  155: [0, 52, 1], // maze vites:2
  156: [0, 26, 1], // spiral vites:2
  157: [0, 27, 1], // zigzag vites:2
  158: [0, 20, 1], // alley vites:2
  159: [0, 20, 1], // containers vites:3
  160: [7, 23, 1], // ferry vites:2 eksik:2.3
  161: [0, 18, 1], // barrels vites:0 eksik:20
  162: [5, 11, 1], // mixed vites:1 eksik:10
  163: [2, 15, 1], // row vites:2
  164: [3, 18, 1], // farmyard vites:2
  165: [5, 26, 1], // station vites:2
  166: [2, 11, 1], // campsite vites:2
  167: [0, 26, 1], // circle vites:2
  168: [0, 22, 1], // barrels vites:0 eksik:20
  169: [4, 10, 1], // mixed vites:2
  170: [8, 35, 1], // row vites:2
  171: [1, 10, 1], // angled vites:2
  172: [2, 7, 1], // crossroads vites:1 eksik:10
  173: [0, 11, 1], // driveway vites:1 eksik:10
  174: [2, 32, 1], // deadend vites:2
  175: [6, 12, 1], // roundabout vites:2
  176: [0, 8, 1], // circle vites:1 eksik:10
  177: [0, 26, 2], // campsite vites:1 eksik:10
  178: [0, 13, 1], // angled vites:2
  179: [3, 12, 1], // crossroads vites:1 eksik:10
  180: [0, 11, 1], // driveway vites:1 eksik:10
  181: [5, 21, 1], // containers vites:3
  182: [0, 23, 1], // loading vites:1 eksik:10
  183: [5, 20, 1], // maze vites:1 eksik:10
  184: [4, 29, 1], // barrels vites:2
  185: [3, 12, 1], // farmyard vites:2
  186: [0, 74, 1], // spiral vites:2
  187: [1, 12, 1], // courtyard vites:2
  188: [6, 20, 1], // containers vites:2
  189: [0, 33, 1], // loading vites:2
  190: [7, 35, 1], // maze vites:2
  191: [0, 31, 1], // apron vites:2
  192: [5, 6, 1], // garage vites:0 eksik:20
  193: [5, 41, 1], // row vites:3
  194: [10, 12, 1], // roundabout vites:2
  195: [0, 25, 1], // spiral vites:2
  196: [4, 26, 1], // loading vites:1 eksik:10
  197: [9, 30, 2], // maze vites:2
  198: [1, 39, 1], // apron vites:2
  199: [5, 8, 1], // garage vites:0 eksik:20
  200: [10, 15, 1], // row vites:2 eksik:1.3
  201: [10, 30, 1], // station vites:2
  202: [4, 11, 1], // parallel vites:1 eksik:10
  203: [5, 20, 1], // column vites:1 eksik:10
  204: [4, 14, 1], // crossroads vites:1 eksik:10
  205: [5, 78, 1], // maze vites:2
  206: [0, 12, 1], // roundabout vites:0 eksik:20
  207: [3, 13, 2], // courtyard vites:2
  208: [8, 17, 1], // station vites:2
  209: [2, 14, 1], // parallel vites:2
  210: [7, 36, 2], // column vites:2
  211: [3, 11, 1], // ferry vites:2
  212: [3, 10, 1], // angled vites:2 eksik:0.8
  213: [0, 28, 1], // zigzag vites:0 eksik:20
  214: [6, 11, 2], // circle vites:2
  215: [8, 29, 1], // row vites:1 eksik:10
  216: [0, 10, 1], // parallel vites:1 eksik:10
  217: [2, 29, 3], // campsite vites:2
  218: [2, 12, 1], // ferry vites:1 eksik:10
  219: [4, 11, 2], // angled vites:2
  220: [0, 37, 1], // zigzag vites:3
  221: [0, 19, 1], // barrels vites:1 eksik:10
  222: [7, 14, 1], // farmyard vites:3
  223: [0, 15, 1], // containers vites:1 eksik:10
  224: [0, 72, 1], // spiral vites:2
  225: [6, 20, 1], // maze vites:1 eksik:10
  226: [1, 15, 1], // loading vites:1 eksik:10
  227: [1, 21, 1], // courtyard vites:2
  228: [0, 20, 2], // barrels vites:1 eksik:10
  229: [1, 14, 1], // farmyard vites:2
  230: [0, 11, 1], // containers vites:0 eksik:20
  231: [2, 14, 1], // deadend vites:2
  232: [3, 21, 1], // driveway vites:2
  233: [6, 13, 1], // column vites:2
  234: [5, 25, 2], // campsite vites:2
  235: [7, 34, 1], // zigzag vites:3
  236: [0, 35, 1], // circle vites:2
  237: [1, 12, 1], // courtyard vites:2
  238: [0, 15, 1], // deadend vites:2
  239: [1, 23, 1], // driveway vites:2
  240: [7, 12, 1], // column vites:1 eksik:10
  241: [8, 10, 2], // alley vites:2
  242: [0, 14, 1], // loading vites:1 eksik:10
  243: [0, 25, 1], // ferry vites:1 eksik:10
  244: [0, 22, 1], // spiral vites:0 eksik:20
  245: [3, 13, 1], // containers vites:2
  246: [8, 39, 2], // maze vites:2
  247: [0, 28, 2], // zigzag vites:2
  248: [11, 11, 2], // alley vites:1 eksik:10
  249: [0, 17, 1], // loading vites:1 eksik:10
  250: [0, 10, 2], // ferry vites:1 eksik:10
  251: [11, 22, 1], // mixed vites:3
  252: [7, 13, 2], // angled vites:2
  253: [0, 17, 2], // parallel vites:2
  254: [5, 16, 1], // station vites:1 eksik:10
  255: [9, 13, 1], // alley vites:0 eksik:20
  256: [1, 14, 1], // crossroads vites:2
  257: [8, 13, 1], // garage vites:1 eksik:10
  258: [7, 19, 1], // mixed vites:3
  259: [6, 26, 2], // row vites:1 eksik:10
  260: [10, 23, 1], // angled vites:1 eksik:20
  261: [0, 18, 2], // barrels vites:0 eksik:20
  262: [2, 16, 1], // farmyard vites:3
  263: [9, 15, 1], // station vites:2
  264: [5, 16, 3], // campsite vites:2
  265: [10, 25, 1], // mixed vites:2
  266: [6, 10, 1], // circle vites:2 eksik:10
  267: [8, 37, 1], // row vites:2 eksik:10
  268: [0, 21, 2], // barrels vites:0 eksik:30
  269: [0, 16, 1], // farmyard vites:3
  270: [9, 27, 2], // station vites:1 eksik:20
  271: [4, 18, 1], // apron vites:3
  272: [12, 32, 1], // garage vites:2 eksik:10
  273: [8, 31, 1], // maze vites:1 eksik:20
  274: [0, 16, 1], // loading vites:1 eksik:20
  275: [7, 9, 1], // roundabout vites:2 eksik:10
  276: [6, 26, 1], // spiral vites:2 eksik:10
  277: [9, 35, 1], // row vites:2 eksik:10
  278: [3, 16, 2], // apron vites:2 eksik:10
  279: [9, 36, 1], // garage vites:2 eksik:10
  280: [8, 32, 1], // maze vites:3
  281: [0, 13, 2], // crossroads vites:1 eksik:20
  282: [6, 23, 2], // deadend vites:1 eksik:20
  283: [0, 13, 1], // roundabout vites:2 eksik:10
  284: [6, 24, 2], // angled vites:1 eksik:20
  285: [0, 11, 1], // driveway vites:1 eksik:20
  286: [0, 28, 1], // courtyard vites:2 eksik:10
  287: [10, 14, 1], // campsite vites:2 eksik:10
  288: [4, 14, 1], // crossroads vites:2 eksik:10
  289: [10, 20, 1], // deadend vites:2 eksik:10
  290: [0, 11, 1], // circle vites:1 eksik:20
  291: [0, 13, 2], // parallel vites:3
  292: [0, 22, 1], // spiral vites:0 eksik:30
  293: [10, 29, 1], // garage vites:2 eksik:10
  294: [8, 17, 1], // station vites:2 eksik:10
  295: [0, 13, 1], // crossroads vites:1 eksik:20
  296: [11, 21, 1], // column vites:2 eksik:10
  297: [8, 14, 1], // roundabout vites:2 eksik:10
  298: [4, 13, 2], // parallel vites:3
  299: [9, 39, 1], // maze vites:0 eksik:30
  300: [9, 15, 2], // garage vites:2 eksik:10
};
