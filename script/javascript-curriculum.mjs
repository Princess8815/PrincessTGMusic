export const LESSONS = [
  {
    "title": "Getting started: your first website",
    "teaching": "No prior knowledge needed. A browser displays HTML (structure), CSS (appearance), and JavaScript (behavior). You can use this school's playground immediately without installing anything. For working on your own computer, install Visual Studio Code from the official download link below, or use a plain-text editor. Create a folder named my-website. In it create index.html, style.css and script.js; make sure the extensions are not .txt. Open index.html in your browser. Save changes and refresh. Press F12 or Ctrl+Shift+I to open developer tools and find the Console. Node.js is optional and not needed for this course.",
    "example": {
      "html": "<h1>Hello, world!</h1>\n<p id=\"message\">My first website.</p>\n<button id=\"hello\">Click me</button>",
      "css": "body { font-family: sans-serif; }\nh1 { color: purple; }",
      "js": "document.querySelector('#hello').addEventListener('click', () => {\n  document.querySelector('#message').textContent = 'I wrote JavaScript!';\n});"
    },
    "practice": "Change the heading, color, and click message. Save the three files locally if you installed an editor. In a real index.html, put <link rel=\"stylesheet\" href=\"style.css\"> in the head and <script src=\"script.js\" defer></script> in the head.",
    "questions": [
      [
        "Which tool displays a web page?",
        [
          "Browser",
          "Spreadsheet",
          "Compiler only",
          "File manager"
        ],
        0
      ],
      [
        "Which file normally describes page structure?",
        [
          "style.css",
          "index.html",
          "script.js",
          "photo.png"
        ],
        1
      ],
      [
        "Which file controls appearance?",
        [
          "script.js",
          "index.html",
          "style.css",
          "README"
        ],
        2
      ],
      [
        "Do you need Node.js to run the examples here?",
        [
          "Yes",
          "Only on Windows",
          "Only on Mac",
          "No"
        ],
        3
      ]
    ]
  },
  {
    "title": "HTML structure and accessibility",
    "teaching": "HTML elements often have opening and closing tags. Attributes add information. Use headings in order, labels for inputs, buttons for actions and semantic elements such as main. A complete document has a doctype, html, head and body. The playground supplies that outer document for you.",
    "example": {
      "html": "<main>\n  <h1>My page</h1>\n  <label for=\"name\">Your name</label>\n  <input id=\"name\" placeholder=\"Type here\">\n  <button>Submit</button>\n</main>",
      "css": "main { max-width: 28rem; margin: auto; }\nlabel { display: block; }",
      "js": ""
    },
    "practice": "Add another labeled input and a paragraph. Match each label's for attribute to the input's id.",
    "questions": [
      [
        "What connects a label to an input?",
        [
          "Matching for and id",
          "Matching colors",
          "A class only",
          "A paragraph"
        ],
        0
      ],
      [
        "What tag represents a button?",
        [
          "<p>",
          "<button>",
          "<h1>",
          "<head>"
        ],
        1
      ],
      [
        "Where does visible content belong?",
        [
          "head",
          "doctype",
          "body",
          "title"
        ],
        2
      ],
      [
        "Which attribute should be unique in a page?",
        [
          "class",
          "style",
          "type",
          "id"
        ],
        3
      ]
    ]
  },
  {
    "title": "CSS: selectors, spacing and layout",
    "teaching": "CSS rules use a selector and declarations. A class selector starts with a dot, an ID selector with #. The box model has content, padding, border and margin. Flexbox and grid arrange elements; responsive layouts should fit narrow screens.",
    "example": {
      "html": "<section class=\"card\"><h2>Axolotl café</h2><p>Welcome!</p></section>\n<section class=\"card\">Today's special</section>",
      "css": "body { display: flex; flex-wrap: wrap; gap: 1rem; }\n.card { padding: 1rem; border: 2px solid purple; border-radius: 12px; background: lavender; color: #202020; }",
      "js": ""
    },
    "practice": "Give the cards different colors, then try display: grid and a two-column layout.",
    "questions": [
      [
        "Which selector targets class=\"card\"?",
        [
          "#card",
          ".card",
          "card()",
          "@card"
        ],
        1
      ],
      [
        "What is space inside the border?",
        [
          "margin",
          "gap",
          "padding",
          "outline"
        ],
        2
      ],
      [
        "Which property changes text color?",
        [
          "color",
          "font-color",
          "text-background",
          "paint"
        ],
        0
      ],
      [
        "Which layout supports rows and columns?",
        [
          "display: none",
          "float only",
          "opacity",
          "display: grid"
        ],
        3
      ]
    ]
  },
  {
    "title": "JavaScript variables, values and operators",
    "teaching": "Use const when you won't reassign a variable and let when you will. Numbers, strings, booleans and null are different values. + adds numbers but joins strings; Number() converts a numeric string. Use arithmetic operators + - * / % **. The console is useful for debugging.",
    "example": {
      "html": "<p id=\"out\"></p>",
      "css": "",
      "js": "const price = 8;\nlet quantity = 3;\nconst total = price * quantity;\ndocument.querySelector('#out').textContent = 'Total: ' + total;\nconsole.log(total);"
    },
    "practice": "Calculate a total with a 10% discount. Try Number('5') + 2 and compare with '5' + 2.",
    "questions": [
      [
        "What is 2 ** 3?",
        [
          "6",
          "8",
          "9",
          "5"
        ],
        1
      ],
      [
        "What does Number('5') + 2 return?",
        [
          "'52'",
          "NaN",
          "7",
          "52"
        ],
        2
      ],
      [
        "Which declaration allows reassignment?",
        [
          "let",
          "const",
          "return",
          "true"
        ],
        0
      ],
      [
        "What is 17 % 5?",
        [
          "3",
          "5",
          "12",
          "2"
        ],
        3
      ]
    ]
  },
  {
    "title": "Decisions and validation",
    "teaching": "An if statement chooses what to run. Use === for strict equality and && / || for logical AND / OR. Validate input before arithmetic using Number.isFinite. An empty string converts to zero, so check it separately. Handle invalid input with a useful error message.",
    "example": {
      "html": "<label for=\"age\">Age</label><input id=\"age\" type=\"number\"><button id=\"check\">Check</button><p id=\"out\"></p>",
      "css": "",
      "js": "document.querySelector('#check').onclick = () => {\n  const raw = document.querySelector('#age').value;\n  const age = Number(raw);\n  if (!raw || !Number.isFinite(age) || age < 0) {\n    document.querySelector('#out').textContent = 'Invalid age';\n  } else {\n    document.querySelector('#out').textContent = age >= 18 ? 'Adult' : 'Under 18';\n  }\n};"
    },
    "practice": "Change the example to validate a temperature or score. Try blank, negative and valid values.",
    "questions": [
      [
        "Which checks strict equality?",
        [
          "=",
          "==",
          "===",
          "=>"
        ],
        2
      ],
      [
        "What does && mean?",
        [
          "OR",
          "AND",
          "NOT",
          "Add"
        ],
        1
      ],
      [
        "Which tests whether a number is finite?",
        [
          "Number.isFinite(x)",
          "x.isString()",
          "Math.round(x)",
          "x.length"
        ],
        0
      ],
      [
        "Why check an empty string before Number()?",
        [
          "It becomes 1",
          "It always throws",
          "It becomes Infinity",
          "It becomes 0"
        ],
        3
      ]
    ]
  },
  {
    "title": "Functions and return values",
    "teaching": "A function is reusable code. Parameters receive inputs, return sends a result back. Local variables belong to their scope. Separate calculation logic from the display so you can test it. A pure function returns a value without changing the page.",
    "example": {
      "html": "<p id=\"out\"></p>",
      "css": "",
      "js": "function square(n) {\n  return n * n;\n}\nconst result = square(7);\ndocument.querySelector('#out').textContent = result;"
    },
    "practice": "Write functions for addition, subtraction and dividing safely. Log several test inputs.",
    "questions": [
      [
        "What does return do?",
        [
          "Ends the function and supplies a value",
          "Creates a CSS rule",
          "Adds an event",
          "Starts a loop"
        ],
        0
      ],
      [
        "What is square(7) if square returns n*n?",
        [
          "14",
          "49",
          "77",
          "7"
        ],
        1
      ],
      [
        "What is a parameter?",
        [
          "A CSS class",
          "A browser tab",
          "A named function input",
          "A file extension"
        ],
        2
      ],
      [
        "What is a pure function?",
        [
          "One that edits the DOM",
          "One that always logs",
          "One that changes a global variable",
          "One that computes without side effects"
        ],
        3
      ]
    ]
  },
  {
    "title": "Arrays, objects and loops",
    "teaching": "Arrays store ordered values and start at index zero. Objects use named properties. Loops repeat work. for...of is convenient for arrays, and map transforms values. Keep related data together instead of duplicating code.",
    "example": {
      "html": "<ul id=\"list\"></ul>",
      "css": "",
      "js": "const numbers = [2, 4, 6];\nfor (const n of numbers) {\n  const item = document.createElement('li');\n  item.textContent = n * n;\n  document.querySelector('#list').append(item);\n}\nconst student = { name: 'Axolotl', grade: 95 };\nconsole.log(student.grade);"
    },
    "practice": "Add a list of calculator operations, then generate buttons from that list.",
    "questions": [
      [
        "What is [10,20,30][0]?",
        [
          "10",
          "20",
          "30",
          "undefined"
        ],
        0
      ],
      [
        "How do you access the grade property?",
        [
          "student[grade()]",
          "student.grade",
          "student->grade",
          "grade.student"
        ],
        1
      ],
      [
        "Which loop iterates array values?",
        [
          "if...else",
          "switch",
          "for...of",
          "return"
        ],
        2
      ],
      [
        "What does map return?",
        [
          "A number always",
          "Nothing",
          "A DOM element",
          "A new array of transformed values"
        ],
        3
      ]
    ]
  },
  {
    "title": "DOM, events and forms",
    "teaching": "The DOM is the browser's representation of HTML. querySelector finds an element, textContent writes text safely, and addEventListener handles clicks or input. Read form values as strings, convert them when appropriate, and prevent form submission if your program handles it itself.",
    "example": {
      "html": "<label for=\"n\">Number</label><input id=\"n\" type=\"number\"><button id=\"double\">Double</button><output id=\"out\"></output>",
      "css": "",
      "js": "const input = document.querySelector('#n');\ndocument.querySelector('#double').addEventListener('click', () => {\n  document.querySelector('#out').textContent = input.value === '' ? 'Enter a number' : Number(input.value) * 2;\n});"
    },
    "practice": "Add a second button to triple the input. Then make the display update on input.",
    "questions": [
      [
        "Which finds the first matching DOM element?",
        [
          "Math.find",
          "document.querySelector",
          "Number.parse",
          "CSS.query"
        ],
        1
      ],
      [
        "What is the usual type of input.value?",
        [
          "Boolean",
          "Array",
          "String",
          "Function"
        ],
        2
      ],
      [
        "Which writes text rather than parsing HTML?",
        [
          "textContent",
          "innerHTML",
          "eval",
          "document.write"
        ],
        0
      ],
      [
        "What listens for a click?",
        [
          "setAttribute",
          "Math.click",
          "querySelectorAll alone",
          "addEventListener('click', handler)"
        ],
        3
      ]
    ]
  },
  {
    "title": "Math and scientific operations",
    "teaching": "Math.sqrt calculates square roots; Math.pow or ** powers; Math.log is natural log and Math.log10 is base-10 log. Math.sin/cos/tan expect radians. Convert degrees using angle * Math.PI / 180. Reject invalid domains: negative square roots, logs of zero or below, division by zero and tangent at odd multiples of 90 degrees. Floating-point results sometimes need tolerance or display rounding.",
    "example": {
      "html": "<p id=\"out\"></p>",
      "css": "",
      "js": "const degrees = 30;\nconst radians = degrees * Math.PI / 180;\nconst result = Math.sin(radians);\ndocument.querySelector('#out').textContent = result.toFixed(8);"
    },
    "practice": "Implement degree/radian conversion, square root, log, and power functions. Compare results with a real calculator.",
    "questions": [
      [
        "What unit does Math.sin expect?",
        [
          "Radians",
          "Degrees",
          "Percent",
          "Gradians"
        ],
        0
      ],
      [
        "Which computes log base 10?",
        [
          "Math.log",
          "Math.log10",
          "Math.exp",
          "Math.abs"
        ],
        1
      ],
      [
        "Which is invalid for a real square root?",
        [
          "4",
          "0",
          "-4",
          "9"
        ],
        2
      ],
      [
        "How do you convert degrees to radians?",
        [
          "x / Math.PI",
          "x * 180",
          "x + Math.PI",
          "x * Math.PI / 180"
        ],
        3
      ]
    ]
  },
  {
    "title": "Debugging, testing and robust applications",
    "teaching": "Use the console and error messages to find the first failing line. Test normal, boundary and invalid inputs; check floating-point values with a tolerance rather than strict equality. Keep HTML, CSS and JS separate, use small functions, avoid eval for calculator input, and make buttons keyboard accessible. Write the final project from scratch using what you have learned.",
    "example": {
      "html": "<p id=\"out\"></p>",
      "css": "",
      "js": "function near(a, b) { return Math.abs(a - b) < 1e-8; }\nconsole.log(near(0.1 + 0.2, 0.3));\nconsole.log(Number.isFinite(1 / 0));\ndocument.querySelector('#out').textContent = 'Check the console!';"
    },
    "practice": "Test a division function with 6/2, 0/2 and 1/0. Make invalid inputs display Error rather than Infinity or NaN.",
    "questions": [
      [
        "Why use a tolerance for floating point?",
        [
          "Some decimals cannot be represented exactly",
          "It changes HTML",
          "It prevents all syntax errors",
          "All numbers are strings"
        ],
        0
      ],
      [
        "What should division by zero display in this project?",
        [
          "Infinity",
          "Error",
          "0",
          "The previous answer"
        ],
        1
      ],
      [
        "Which is safer than evaluating an arbitrary expression?",
        [
          "eval",
          "new Function",
          "Explicit operation dispatch",
          "document.write"
        ],
        2
      ],
      [
        "Which inputs belong in a test suite?",
        [
          "Only easy inputs",
          "Only random inputs",
          "Only valid integers",
          "Normal, boundary and invalid inputs"
        ],
        3
      ]
    ]
  }
];
export const PRACTICE_PASS=75;
export const FINAL_PASS=80;
export const OPERATIONS=['add','subtract','multiply','divide','mod','pow','sqrt','sin','cos','tan','ln','log10','exp','abs','factorial','reciprocal'];
