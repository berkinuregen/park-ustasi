// tools/uret.mjs üretir: bölüm → [salt, par]. Elle düzenleme.
export default {
  11: [1, 12], // column vites:0 eksik:5.9
  12: [4, 10], // column vites:0 eksik:18.6
  13: [8, 12], // column vites:0 eksik:11.5
  14: [1, 10], // row vites:0
  15: [11, 12], // column vites:0 eksik:20.3
  16: [11, 10], // column vites:0 eksik:20.3
  17: [0, 15], // alley vites:0
  18: [7, 10], // column vites:0 eksik:11.8
  19: [0, 15], // row vites:0
  20: [2, 13], // angled vites:1
  21: [0, 15], // column vites:1
  22: [0, 11], // alley vites:0
  23: [0, 12], // row vites:0
  24: [0, 18], // row vites:2
  25: [0, 14], // angled vites:1
  26: [0, 16], // station vites:1
  27: [0, 14], // alley vites:0
  28: [1, 12], // column vites:0
  29: [0, 11], // parallel vites:0
  30: [0, 24], // maze vites:1
  31: [0, 11], // station vites:0
  32: [4, 14], // angled vites:1
  33: [0, 11], // alley vites:0
  34: [0, 15], // parallel vites:1
  35: [4, 12], // column vites:1
  36: [0, 14], // row vites:0
  37: [0, 12], // angled vites:1
  38: [0, 10], // alley vites:0
  39: [0, 12], // driveway vites:0
  40: [1, 11], // deadend vites:0
  41: [0, 25], // row vites:0
  42: [0, 14], // angled vites:1
  43: [0, 11], // station vites:0
  44: [0, 12], // parallel vites:0
  45: [0, 25], // maze vites:1
  46: [0, 15], // alley vites:0
  47: [2, 14], // garage vites:1
  48: [0, 12], // driveway vites:0
  49: [0, 14], // parallel vites:1
  50: [0, 26], // maze vites:2
  51: [0, 10], // station vites:0
  52: [0, 10], // garage vites:0
  53: [1, 12], // deadend vites:0
  54: [0, 11], // driveway vites:0
  55: [0, 13], // column vites:1
  56: [0, 14], // row vites:0
  57: [0, 15], // loading vites:1
  58: [3, 13], // angled vites:1
  59: [3, 15], // station vites:2
  60: [2, 14], // alley vites:1
  61: [3, 15], // parallel vites:1
  62: [2, 24], // maze vites:1
  63: [0, 17], // driveway vites:3
  64: [0, 12], // station vites:1
  65: [1, 13], // angled vites:2
  66: [3, 10], // deadend vites:0 eksik:10
  67: [0, 26], // maze vites:2
  68: [1, 17], // driveway vites:3
  69: [1, 11], // garage vites:1 eksik:3.8
  70: [1, 17], // mixed vites:1
  71: [2, 15], // deadend vites:2
  72: [0, 17], // loading vites:1
  73: [0, 17], // driveway vites:3
  74: [5, 15], // garage vites:1
  75: [0, 12], // column vites:1
  76: [0, 18], // row vites:1
  77: [2, 14], // angled vites:1
  78: [0, 17], // station vites:1
  79: [0, 14], // parallel vites:1
  80: [3, 23], // maze vites:2
  81: [0, 12], // alley vites:1
  82: [0, 17], // driveway vites:3
  83: [0, 17], // station vites:2
  84: [6, 11], // deadend vites:1
  85: [2, 24], // maze vites:1
  86: [3, 13], // parallel vites:1
  87: [2, 13], // garage vites:1
  88: [0, 16], // driveway vites:3
  89: [0, 16], // loading vites:1
  90: [4, 14], // deadend vites:2
  91: [9, 19], // maze vites:1
  92: [1, 11], // mixed vites:1
  93: [1, 14], // garage vites:1
  94: [7, 12], // column vites:1
  95: [1, 20], // row vites:1
  96: [3, 12], // alley vites:1
  97: [0, 12], // station vites:1
  98: [0, 11], // parallel vites:1
  99: [0, 21], // maze vites:1
  100: [4, 10], // angled vites:1
  101: [1, 11], // alley vites:1
  102: [0, 13], // driveway vites:1
  103: [0, 12], // parallel vites:1
  104: [1, 12], // deadend vites:2
  105: [0, 22], // maze vites:1
  106: [3, 16], // station vites:2
  107: [5, 12], // garage vites:1
  108: [0, 13], // driveway vites:1
  109: [0, 14], // loading vites:1
  110: [0, 11], // deadend vites:1
  111: [3, 23], // maze vites:1
  112: [0, 11], // mixed vites:1
  113: [0, 16], // garage vites:2
  114: [0, 9], // column vites:1
  115: [4, 13], // row vites:1
  116: [5, 12], // angled vites:1
  117: [0, 15], // station vites:1
  118: [0, 10], // parallel vites:1
  119: [6, 21], // maze vites:1
  120: [0, 11], // alley vites:2
  121: [0, 12], // driveway vites:1
  122: [1, 13], // station vites:1
  123: [0, 10], // parallel vites:1
  124: [2, 14], // deadend vites:2
  125: [2, 24], // maze vites:3
  126: [2, 10], // garage vites:2
  127: [0, 12], // driveway vites:1
  128: [0, 12], // parallel vites:2
  129: [0, 14], // loading vites:1
  130: [2, 13], // deadend vites:2
  131: [2, 13], // mixed vites:2
  132: [2, 10], // garage vites:1
  133: [0, 12], // driveway vites:1
  134: [0, 13], // column vites:1
  135: [1, 13], // row vites:1
  136: [1, 11], // angled vites:2
  137: [0, 15], // station vites:1
  138: [0, 11], // parallel vites:1
  139: [1, 21], // maze vites:2
  140: [0, 14], // alley vites:0 eksik:10
  141: [0, 12], // driveway vites:1
  142: [0, 15], // station vites:1
  143: [1, 9], // parallel vites:1
  144: [0, 13], // deadend vites:2
  145: [4, 19], // maze vites:2
  146: [1, 9], // garage vites:1
  147: [0, 11], // driveway vites:1
  148: [0, 14], // loading vites:1
  149: [2, 13], // deadend vites:2
  150: [6, 18], // maze vites:0 eksik:20
  151: [2, 13], // mixed vites:2
  152: [0, 11], // garage vites:1
  153: [5, 10], // column vites:1
  154: [0, 12], // row vites:2
  155: [3, 11], // alley vites:1
  156: [8, 15], // station vites:2
  157: [0, 10], // parallel vites:2
  158: [5, 23], // maze vites:2
  159: [8, 11], // angled vites:2
  160: [9, 10], // alley vites:1 eksik:10
  161: [0, 12], // driveway vites:1 eksik:10
  162: [2, 10], // parallel vites:2
  163: [1, 12], // deadend vites:2
  164: [8, 19], // maze vites:2
  165: [2, 16], // station vites:2
  166: [5, 11], // garage vites:1 eksik:10
  167: [11, 14], // driveway vites:3
  168: [0, 13], // loading vites:1 eksik:10
  169: [3, 13], // deadend vites:2
  170: [7, 24], // maze vites:2
  171: [6, 12], // mixed vites:2
  172: [7, 8], // garage vites:1 eksik:10
  173: [8, 9], // column vites:1 eksik:10
  174: [4, 14], // row vites:1 eksik:10
  175: [5, 10], // alley vites:1 eksik:10
  176: [5, 12], // station vites:2
  177: [0, 12], // parallel vites:3
  178: [7, 21], // maze vites:2
  179: [6, 11], // angled vites:2
  180: [0, 11], // driveway vites:1 eksik:10
  181: [10, 14], // station vites:2
  182: [0, 11], // parallel vites:2
  183: [0, 12], // deadend vites:2
  184: [7, 19], // maze vites:2
  185: [6, 11], // garage vites:1 eksik:10
  186: [0, 10], // driveway vites:1 eksik:10
  187: [0, 13], // parallel vites:4
  188: [10, 14], // loading vites:2
  189: [7, 11], // deadend vites:2 eksik:6.6
  190: [8, 9], // mixed vites:2
  191: [9, 13], // garage vites:3
  192: [0, 11], // driveway vites:1 eksik:10
  193: [6, 10], // column vites:1 eksik:10
  194: [11, 16], // row vites:2
  195: [3, 9], // angled vites:2
  196: [9, 12], // station vites:2
  197: [0, 11], // parallel vites:2
  198: [6, 18], // maze vites:2
  199: [6, 10], // alley vites:2
  200: [0, 11], // driveway vites:1 eksik:10
  201: [8, 9], // station vites:2
  202: [7, 10], // parallel vites:2
  203: [0, 14], // deadend vites:2
  204: [9, 20], // maze vites:2
  205: [5, 9], // garage vites:1 eksik:10
  206: [13, 12], // driveway vites:3
  207: [0, 12], // parallel vites:2
  208: [5, 14], // loading vites:2
  209: [0, 14], // deadend vites:2
  210: [9, 15], // mixed vites:1 eksik:10
  211: [7, 10], // garage vites:1 eksik:10
  212: [8, 14], // column vites:1 eksik:10
  213: [10, 11], // row vites:2
  214: [4, 9], // alley vites:1 eksik:10
  215: [9, 15], // station vites:2
  216: [2, 9], // parallel vites:3
  217: [6, 19], // maze vites:2 eksik:0.2
  218: [1, 11], // angled vites:2
  219: [4, 9], // alley vites:2
  220: [15, 12], // driveway vites:3
  221: [2, 8], // parallel vites:2
  222: [0, 13], // deadend vites:2
  223: [9, 17], // maze vites:2
  224: [8, 9], // station vites:2
  225: [9, 11], // garage vites:2
  226: [14, 11], // driveway vites:3
  227: [13, 14], // loading vites:2 eksik:1.9
  228: [1, 13], // deadend vites:2 eksik:1.7
  229: [12, 17], // maze vites:2 eksik:0.6
  230: [9, 10], // mixed vites:2
  231: [5, 14], // garage vites:1 eksik:10
  232: [7, 13], // column vites:1 eksik:10
  233: [9, 8], // row vites:2
  234: [0, 13], // alley vites:2
  235: [11, 15], // station vites:2
  236: [2, 9], // parallel vites:1 eksik:10
  237: [15, 19], // maze vites:2
  238: [15, 8], // angled vites:1 eksik:10
  239: [9, 13], // alley vites:2 eksik:0.4
  240: [14, 14], // driveway vites:5
  241: [5, 10], // parallel vites:2
  242: [11, 10], // deadend vites:2
  243: [9, 22], // maze vites:2
  244: [10, 13], // garage vites:2
  245: [15, 12], // driveway vites:3
  246: [4, 12], // parallel vites:5
  247: [9, 15], // loading vites:2
  248: [5, 12], // deadend vites:2
  249: [12, 11], // mixed vites:3
  250: [10, 13], // garage vites:4
  251: [14, 12], // driveway vites:3
  252: [10, 11], // column vites:1 eksik:10
  253: [8, 13], // row vites:2
  254: [4, 6], // angled vites:0 eksik:20
  255: [12, 14], // station vites:2
  256: [0, 9], // parallel vites:2
  257: [7, 18], // maze vites:2 eksik:4.2
  258: [9, 10], // alley vites:1 eksik:10
  259: [15, 12], // driveway vites:3
  260: [13, 18], // station vites:4
  261: [4, 9], // parallel vites:2
  262: [5, 15], // deadend vites:4
  263: [10, 16], // maze vites:1 eksik:10
  264: [8, 11], // garage vites:1 eksik:10
  265: [15, 11], // driveway vites:3
  266: [5, 11], // parallel vites:3 eksik:1.3
  267: [13, 15], // loading vites:2 eksik:10
  268: [7, 12], // deadend vites:2 eksik:10
  269: [8, 9], // mixed vites:2 eksik:12.8
  270: [13, 8], // garage vites:2 eksik:10
  271: [0, 10], // driveway vites:1 eksik:20
  272: [9, 11], // column vites:1 eksik:20
  273: [9, 15], // row vites:2 eksik:11.8
  274: [8, 12], // angled vites:2 eksik:10
  275: [12, 14], // station vites:2 eksik:10
  276: [11, 18], // maze vites:0 eksik:31.3
  277: [3, 11], // parallel vites:4 eksik:0.9
  278: [6, 9], // alley vites:2 eksik:10
  279: [1, 10], // driveway vites:1 eksik:20
  280: [15, 14], // station vites:2 eksik:10.9
  281: [11, 14], // deadend vites:4
  282: [10, 18], // maze vites:2 eksik:11.3
  283: [2, 12], // parallel vites:2 eksik:12.3
  284: [10, 13], // garage vites:1 eksik:20
  285: [1, 9], // driveway vites:1 eksik:20
  286: [13, 16], // loading vites:2 eksik:10
  287: [13, 10], // deadend vites:3 eksik:1.3
  288: [13, 20], // maze vites:2 eksik:10
  289: [8, 13], // mixed vites:2 eksik:10.9
  290: [10, 13], // garage vites:2 eksik:10
  291: [9, 11], // column vites:1 eksik:20
  292: [10, 8], // row vites:2 eksik:10.4
  293: [8, 11], // alley vites:0 eksik:30
  294: [11, 15], // station vites:2 eksik:10
  295: [2, 12], // parallel vites:5 eksik:0.9
  296: [13, 20], // maze vites:2 eksik:10
  297: [6, 8], // angled vites:2 eksik:10.4
  298: [6, 11], // alley vites:0 eksik:30
  299: [0, 10], // driveway vites:1 eksik:20
  300: [1, 10], // parallel vites:2 eksik:10
};
