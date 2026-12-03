export const APPLICATION_PAGES = [
  [
    {
      "title": "Arrays and zero-based indexes",
      "teach": "An array stores an ordered list of values in square brackets. Indexes start at 0. fruits[0] reads the first value; fruits[1] reads the second. length tells how many items there are, so the last index is length - 1. Arrays can hold mixed types but related values of the same type are often easier to handle. Accessing an out-of-range index gives undefined.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const fruits = ['apple','pear','plum'];\ndocument.querySelector('#out').textContent = fruits[fruits.length - 1];"
      },
      "task": "Make an array of numbers 10, 20, 30. Read the second value and display 20.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const numbers = [];\n// Read second item"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "20"
        }
      ],
      "questions": [
        [
          "What is the first array index?",
          [
            "0",
            "1",
            "-1",
            "length"
          ],
          0
        ],
        [
          "What is [10,20,30][1]?",
          [
            "20",
            "10",
            "30",
            "undefined"
          ],
          0
        ],
        [
          "Which gives an array's size?",
          [
            "length",
            "count() always",
            "index",
            "size() always"
          ],
          0
        ],
        [
          "What is the last index of a five-item array?",
          [
            "4",
            "5",
            "6",
            "0"
          ],
          0
        ]
      ]
    },
    {
      "title": "Add, remove and update array items",
      "teach": "push adds items to the end and returns the new length. pop removes and returns the last item. unshift adds to the beginning; shift removes the first item. Assign to an index to update it. const prevents reassigning the array variable but does not freeze the array's contents. join(', ') combines items into a string.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const items = ['HTML','CSS'];\nitems.push('JS');\nitems[0] = 'HTML5';\ndocument.querySelector('#out').textContent = items.join(', ');"
      },
      "task": "Start with ['red','blue']; push green, then shift the first item. Join with ', ' and display blue, green.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const colors = ['red','blue'];\n// Modify and join"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "blue, green"
        }
      ],
      "questions": [
        [
          "What does push add to?",
          [
            "The end",
            "The beginning only",
            "A random index",
            "A CSS file"
          ],
          0
        ],
        [
          "What does pop remove?",
          [
            "The last item",
            "The first item",
            "All items",
            "Nothing"
          ],
          0
        ],
        [
          "Can a const array's contents be modified?",
          [
            "Yes, unless otherwise frozen",
            "Never",
            "Only with CSS",
            "Only with return"
          ],
          0
        ],
        [
          "What does join(', ') return?",
          [
            "A string",
            "A boolean",
            "An array",
            "A number"
          ],
          0
        ]
      ]
    },
    {
      "title": "Objects and named properties",
      "teach": "An object groups related properties using braces: const user = { name: 'Alex', score: 10 };. Dot notation reads a known property; bracket notation can use a variable key. Set user.score = 20 to update it. Objects can contain arrays and other objects. Unlike array indexes, property names describe what data means.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const student = {name:'Alex',score:10};\nstudent.score += 5;\ndocument.querySelector('#out').textContent = student.name + ': ' + student.score;"
      },
      "task": "Create item with name Axolotl and price 12. Update price to 15 and display Axolotl: 15.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Create an object"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "Axolotl: 15"
        }
      ],
      "questions": [
        [
          "How do you read student.score?",
          [
            "student.score",
            "student->score",
            "score.student",
            "student[score()]"
          ],
          0
        ],
        [
          "Which reads a property using a variable key?",
          [
            "student[key]",
            "student.key always",
            "key.student",
            "student(key)"
          ],
          0
        ],
        [
          "What encloses an object literal?",
          [
            "Curly braces",
            "Angle brackets",
            "Quotes alone",
            "Parentheses alone"
          ],
          0
        ],
        [
          "Can an object contain an array?",
          [
            "Yes",
            "Never",
            "Only in CSS",
            "Only in a function name"
          ],
          0
        ]
      ]
    },
    {
      "title": "Loops: repeat work",
      "teach": "A for loop has initialization, condition and update: for (let i=0; i<3; i++) { ... }. for...of visits array values. while repeats as long as a condition is true. Make sure a loop eventually stops; an infinite loop can freeze a browser. break exits a loop and continue skips to the next iteration.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "let total = 0;\nfor (const n of [2,4,6]) { total += n; }\ndocument.querySelector('#out').textContent = total;"
      },
      "task": "Use a for...of loop to sum [3,5,7,9] and display 24.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const numbers = [3,5,7,9];\nlet total = 0;\n// Loop and display"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "24"
        }
      ],
      "questions": [
        [
          "Which iterates array values?",
          [
            "for...of",
            "if",
            "switch",
            "return"
          ],
          0
        ],
        [
          "What does i++ do?",
          [
            "Increments i by one",
            "Doubles i",
            "Resets i",
            "Compares i"
          ],
          0
        ],
        [
          "Which exits a loop?",
          [
            "break",
            "continue",
            "const",
            "style"
          ],
          0
        ],
        [
          "What risk comes from a while condition that never becomes false?",
          [
            "An infinite loop",
            "A stylesheet",
            "A new HTML tag",
            "Automatic success"
          ],
          0
        ]
      ]
    },
    {
      "title": "Map, filter, reduce and rendering lists",
      "teach": "map builds a new array by transforming each element. filter keeps values whose callback returns truthy. reduce combines elements into an accumulator; pass an initial value to avoid ambiguity. For example, numbers.reduce((sum,n)=>sum+n,0) adds values. Use textContent when rendering data to avoid treating it as HTML.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const numbers = [1,2,3,4];\nconst result = numbers.filter(n=>n%2===0).map(n=>n*n);\ndocument.querySelector('#out').textContent = result.join(', ');"
      },
      "task": "Filter [1,2,3,4,5,6] to even numbers, square each, and display 4, 16, 36.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const numbers = [1,2,3,4,5,6];\n// Filter, map and join"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "4, 16, 36"
        }
      ],
      "questions": [
        [
          "What does map produce?",
          [
            "A transformed array",
            "A single number always",
            "A CSS selector",
            "No return value"
          ],
          0
        ],
        [
          "Which keeps matching values?",
          [
            "filter",
            "push",
            "pop",
            "join"
          ],
          0
        ],
        [
          "What does reduce combine values into?",
          [
            "An accumulator",
            "An HTML element always",
            "A file",
            "A new browser tab"
          ],
          0
        ],
        [
          "Which safely displays plain data?",
          [
            "textContent",
            "eval",
            "document.write",
            "innerHTML for untrusted data"
          ],
          0
        ]
      ]
    }
  ],
  [
    {
      "title": "Find and inspect DOM elements",
      "teach": "The DOM is a tree of elements. document.querySelector uses CSS selector syntax and returns the first match or null. querySelectorAll returns a static NodeList of all matches. getElementById finds an ID without a #. Check for null before accessing properties. Use textContent for plain text and classList to modify classes.",
      "example": {
        "html": "<p class=\"note\">A</p><p class=\"note\">B</p><p id=\"out\"></p>",
        "css": "",
        "js": "const notes = document.querySelectorAll('.note');\ndocument.getElementById('out').textContent = notes.length;"
      },
      "task": "Use querySelectorAll to count three .note elements. Display 3.",
      "starter": {
        "html": "<p class=\"note\">A</p><p class=\"note\">B</p><p class=\"note\">C</p><p id=\"out\"></p>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "3"
        }
      ],
      "questions": [
        [
          "Which returns all CSS selector matches?",
          [
            "querySelectorAll",
            "querySelector",
            "getElementById",
            "Math.find"
          ],
          0
        ],
        [
          "What does querySelector return with no match?",
          [
            "null",
            "0",
            "false always",
            "empty string"
          ],
          0
        ],
        [
          "What selector finds id out?",
          [
            "#out",
            ".out",
            "out()",
            "@out"
          ],
          0
        ],
        [
          "What does getElementById take?",
          [
            "The ID without #",
            "A CSS class only",
            "An HTML file",
            "A number only"
          ],
          0
        ]
      ]
    },
    {
      "title": "Create, append and remove elements",
      "teach": "document.createElement('li') creates an element that is not yet in the document. Set its textContent, then append it to a parent. remove() removes a node. replaceChildren() clears or replaces children. Using DOM creation and textContent avoids injecting untrusted markup. Use loops to create lists from data.",
      "example": {
        "html": "<ul id=\"list\"></ul>",
        "css": "",
        "js": "for (const name of ['Alex','Sam']) {\n  const li = document.createElement('li');\n  li.textContent = name;\n  document.querySelector('#list').append(li);\n}"
      },
      "task": "Use JavaScript to create list items HTML, CSS and JavaScript in #list.",
      "starter": {
        "html": "<ul id=\"list\"></ul>",
        "css": "",
        "js": "const topics = ['HTML','CSS','JavaScript'];\n// Create items"
      },
      "checks": [
        {
          "selector": "#list li:nth-child(1)",
          "kind": "text",
          "value": "HTML"
        },
        {
          "selector": "#list li:nth-child(2)",
          "kind": "text",
          "value": "CSS"
        },
        {
          "selector": "#list li:nth-child(3)",
          "kind": "text",
          "value": "JavaScript"
        }
      ],
      "questions": [
        [
          "What creates an element?",
          [
            "document.createElement",
            "Math.create",
            "document.querySelector",
            "CSS.create"
          ],
          0
        ],
        [
          "Which adds a child to a parent?",
          [
            "append",
            "remove",
            "trim",
            "toFixed"
          ],
          0
        ],
        [
          "Which removes a node?",
          [
            "remove()",
            "append()",
            "return()",
            "map()"
          ],
          0
        ],
        [
          "Why use textContent for user strings?",
          [
            "Treats text as text, not markup",
            "Always executes scripts",
            "Changes CSS automatically",
            "Saves to disk"
          ],
          0
        ]
      ]
    },
    {
      "title": "Events, handlers and event objects",
      "teach": "addEventListener registers a callback for a named event. The callback receives an event object: event.target is the element where the event originated. Use input for live input changes and click for buttons. A listener should update state then render the UI. Do not run the handler immediately by passing handler() instead of handler.",
      "example": {
        "html": "<button id=\"go\">Add one</button><p id=\"out\">0</p>",
        "css": "",
        "js": "let count=0;\ndocument.querySelector('#go').addEventListener('click', () => {\n count++;\n document.querySelector('#out').textContent=count;\n});"
      },
      "task": "Make the button add 2 to a counter starting at 0. One click must show 2 and another 4.",
      "starter": {
        "html": "<button id=\"go\">Add two</button><p id=\"out\">0</p>",
        "css": "",
        "js": "let count=0;\n// Register click"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "0"
        },
        {
          "selector": "#out",
          "kind": "text",
          "value": "2",
          "click": "#go"
        },
        {
          "selector": "#out",
          "kind": "text",
          "value": "4",
          "click": "#go"
        }
      ],
      "questions": [
        [
          "What event responds to typing in an input?",
          [
            "input",
            "style",
            "folder",
            "return"
          ],
          0
        ],
        [
          "What is event.target?",
          [
            "The originating element",
            "The CSS file",
            "The browser folder",
            "A number always"
          ],
          0
        ],
        [
          "How pass a named function as a listener?",
          [
            "addEventListener('click', handler)",
            "addEventListener('click', handler())",
            "handler.css",
            "handler.html"
          ],
          0
        ],
        [
          "When is a click listener called?",
          [
            "On a click",
            "Every time a file saves",
            "At CSS compile time",
            "Only when a folder opens"
          ],
          0
        ]
      ]
    },
    {
      "title": "Read inputs and handle forms",
      "teach": "input.value is a string even for type=number. Trim and check for blank, convert with Number and validate finite values. Use a form submit handler and event.preventDefault() to keep your page from navigating. A native submit button supports keyboard Enter. In the sandbox actual network form submission is blocked, but the event can still drive local logic.",
      "example": {
        "html": "<form id=\"form\"><label for=\"n\">Number</label><input id=\"n\" type=\"number\" value=\"5\"><button>Double</button></form><output id=\"out\"></output>",
        "css": "",
        "js": "document.querySelector('#form').addEventListener('submit', e=>{\n e.preventDefault();\n const raw=document.querySelector('#n').value;\n const n=Number(raw);\n document.querySelector('#out').textContent=raw!==''&&Number.isFinite(n)?n*2:'Error';\n});"
      },
      "task": "Make the form triple its numeric input, initially 4. Click Calculate to display 12.",
      "starter": {
        "html": "<form id=\"form\"><label for=\"n\">Number</label><input id=\"n\" type=\"number\" value=\"4\"><button id=\"go\">Calculate</button></form><output id=\"out\"></output>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "12",
          "click": "#go"
        }
      ],
      "questions": [
        [
          "What is the type of input.value?",
          [
            "String",
            "Number always",
            "Array",
            "Boolean"
          ],
          0
        ],
        [
          "What prevents the normal submit action?",
          [
            "event.preventDefault()",
            "event.target()",
            "Math.floor()",
            "document.close()"
          ],
          0
        ],
        [
          "What should be checked before Number(raw)?",
          [
            "Whether input is blank",
            "The screen brightness",
            "The file size",
            "The browser brand"
          ],
          0
        ],
        [
          "What event handles form submission?",
          [
            "submit",
            "color",
            "size",
            "download"
          ],
          0
        ]
      ]
    },
    {
      "title": "State, classes and a small interactive app",
      "teach": "State is data describing your app now. Keep state in variables and update the DOM from it in a render function. classList.add, remove and toggle change classes without rebuilding an element. Store the current value in state rather than trying to parse formatted display text. A reset button restores the initial state. This pattern will help with the calculator.",
      "example": {
        "html": "<button id=\"add\">Add</button><button id=\"reset\">Reset</button><p id=\"out\">0</p>",
        "css": "#out.active { color:green; }",
        "js": "let count=0;\nfunction render(){const out=document.querySelector('#out');out.textContent=count;out.classList.toggle('active',count>0);}\ndocument.querySelector('#add').onclick=()=>{count++;render();};\ndocument.querySelector('#reset').onclick=()=>{count=0;render();};"
      },
      "task": "Make Add increase count by 5, Reset set it to 0. Update #out after each click.",
      "starter": {
        "html": "<button id=\"add\">Add</button><button id=\"reset\">Reset</button><p id=\"out\">0</p>",
        "css": "",
        "js": "let count=0;\n// Render and events"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "5",
          "click": "#add"
        },
        {
          "selector": "#out",
          "kind": "text",
          "value": "10",
          "click": "#add"
        },
        {
          "selector": "#out",
          "kind": "text",
          "value": "0",
          "click": "#reset"
        }
      ],
      "questions": [
        [
          "What is state?",
          [
            "Data describing the current app",
            "A CSS filename",
            "A browser tab title",
            "A closing tag"
          ],
          0
        ],
        [
          "Which toggles a CSS class?",
          [
            "classList.toggle",
            "classList.deleteAll",
            "Math.toggle",
            "document.style()"
          ],
          0
        ],
        [
          "What should a reset do?",
          [
            "Restore initial state and render",
            "Reinstall VS Code",
            "Delete the page",
            "Open a popup"
          ],
          0
        ],
        [
          "Why use a render function?",
          [
            "Keep display in sync with data",
            "Avoid all functions",
            "Make variables public",
            "Disable HTML"
          ],
          0
        ]
      ]
    }
  ],
  [
    {
      "title": "Math constants and numeric precision",
      "teach": "Math is a built-in object with methods and constants. Math.PI is π and Math.E is Euler's number. Math.abs gives magnitude; Math.round rounds to nearest integer, floor rounds down and ceil rounds up. Floating-point numbers cannot represent every decimal exactly. Compare with a tolerance such as Math.abs(actual-expected)<1e-8. Use toFixed for display only when appropriate.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const x = 0.1 + 0.2;\ndocument.querySelector('#out').textContent = Math.abs(x - 0.3) < 1e-8;"
      },
      "task": "Calculate Math.abs(-12) + Math.floor(3.9) and display 15.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Use Math methods"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "15"
        }
      ],
      "questions": [
        [
          "What is Math.abs(-12)?",
          [
            "12",
            "-12",
            "0",
            "NaN"
          ],
          0
        ],
        [
          "What is Math.floor(3.9)?",
          [
            "3",
            "4",
            "3.9",
            "0"
          ],
          0
        ],
        [
          "What is Math.PI?",
          [
            "The approximation of π",
            "A string",
            "A random number",
            "A CSS property"
          ],
          0
        ],
        [
          "Why use tolerance for decimal tests?",
          [
            "Floating-point representation can be inexact",
            "It changes CSS",
            "It makes every result zero",
            "Numbers are always strings"
          ],
          0
        ]
      ]
    },
    {
      "title": "Powers, roots and reciprocal",
      "teach": "a ** b raises a to b, equivalent to Math.pow(a,b). Math.sqrt(x) computes the nonnegative square root; negative real inputs give NaN. A reciprocal is 1/x; x=0 is invalid for a finite calculator. Check domains and reject any non-finite result. Use Math.sqrt(49) rather than guessing a root.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const x = 49;\nconst result = x>=0 ? Math.sqrt(x) : 'Error';\ndocument.querySelector('#out').textContent = result;"
      },
      "task": "Write root(x) returning Error if x is negative, otherwise Math.sqrt(x). Display root(-9).",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Define root"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "Error"
        }
      ],
      "questions": [
        [
          "What is Math.sqrt(81)?",
          [
            "9",
            "8",
            "40.5",
            "NaN"
          ],
          0
        ],
        [
          "What is 3 ** 4?",
          [
            "81",
            "12",
            "64",
            "7"
          ],
          0
        ],
        [
          "What is the reciprocal of 4?",
          [
            "0.25",
            "4",
            "16",
            "-4"
          ],
          0
        ],
        [
          "What input is invalid for a real square root?",
          [
            "-4",
            "0",
            "4",
            "9"
          ],
          0
        ]
      ]
    },
    {
      "title": "Degrees, radians and trigonometry",
      "teach": "Math.sin, Math.cos and Math.tan take radians, not degrees. Convert degrees to radians with x*Math.PI/180. Convert radians to degrees with x*180/Math.PI. sin(30°)=0.5 and cos(60°)=0.5. Tangent is undefined at odd multiples of 90°. Since floating point may produce a huge finite value there, reject when Math.abs(Math.cos(angle)) < 1e-10. Keep a degree/radian mode in your calculator.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const degrees = 30;\nconst angle = degrees*Math.PI/180;\ndocument.querySelector('#out').textContent = Math.sin(angle).toFixed(6);"
      },
      "task": "Convert 60 degrees to radians, compute cosine, display to six decimal places: 0.500000.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const degrees = 60;\n// Convert and calculate"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "0.500000"
        }
      ],
      "questions": [
        [
          "What unit does Math.sin expect?",
          [
            "Radians",
            "Degrees",
            "Percent",
            "Pixels"
          ],
          0
        ],
        [
          "Which converts degrees to radians?",
          [
            "x*Math.PI/180",
            "x*180/Math.PI",
            "x/180 alone",
            "x+Math.PI"
          ],
          0
        ],
        [
          "What is cos(60°)?",
          [
            "0.5",
            "1",
            "0",
            "60"
          ],
          0
        ],
        [
          "What should tan(90°) display?",
          [
            "Error",
            "0",
            "1",
            "90"
          ],
          0
        ]
      ]
    },
    {
      "title": "Logarithms and exponential functions",
      "teach": "Math.log(x) is the natural logarithm (base e); Math.log10(x) is base 10. Both require x>0 for real, finite answers. Math.exp(x) computes e**x. log10(1000)=3 because 10**3=1000. ln(Math.E)=1. Very large exponential results can overflow, so check Number.isFinite before display.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const n=1000;\nconst result=n>0?Math.log10(n):'Error';\ndocument.querySelector('#out').textContent=result;"
      },
      "task": "Write ln(x) that returns Error for x<=0 and Math.log(x) otherwise. Display ln(0).",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Define and test ln"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "Error"
        }
      ],
      "questions": [
        [
          "Which computes base-10 logarithms?",
          [
            "Math.log10",
            "Math.log",
            "Math.exp",
            "Math.abs"
          ],
          0
        ],
        [
          "What is log10(1000)?",
          [
            "3",
            "100",
            "10",
            "0"
          ],
          0
        ],
        [
          "Which input is invalid for ln?",
          [
            "0",
            "1",
            "2",
            "Math.E"
          ],
          0
        ],
        [
          "What does Math.exp(x) compute?",
          [
            "e raised to x",
            "x squared",
            "10 divided by x",
            "The remainder"
          ],
          0
        ]
      ]
    },
    {
      "title": "Factorials and scientific operation dispatch",
      "teach": "Factorial n! multiplies integers from 1 through n. 0!=1. A real integer factorial function rejects non-integers, negatives and n>170 to avoid overflow. Initialize product=1 and loop from 2 to n inclusive. Organize your calculator with explicit operation names and functions or a switch. Do not evaluate user-entered strings with eval. Reject invalid or non-finite results.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function factorial(n){\n if(!Number.isInteger(n)||n<0||n>170)return 'Error';\n let result=1;\n for(let i=2;i<=n;i++)result*=i;\n return result;\n}\ndocument.querySelector('#out').textContent=factorial(5);"
      },
      "task": "Implement factorial(n) and display factorial(6). It should produce 720 and reject invalid domains.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Implement factorial"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "720"
        }
      ],
      "questions": [
        [
          "What is 0!?",
          [
            "1",
            "0",
            "Error",
            "Infinity"
          ],
          0
        ],
        [
          "What is 5!?",
          [
            "120",
            "25",
            "15",
            "5"
          ],
          0
        ],
        [
          "Which checks an integer?",
          [
            "Number.isInteger",
            "Number.isFinite only",
            "Math.abs",
            "String.length"
          ],
          0
        ],
        [
          "What is safer than eval for operation input?",
          [
            "Explicit switch or operation map",
            "new Function",
            "innerHTML",
            "document.write"
          ],
          0
        ]
      ]
    }
  ],
  [
    {
      "title": "Read errors and locate bugs",
      "teach": "A syntax error means code cannot be parsed, often a missing quote, parenthesis or brace. A ReferenceError often means an unknown name; a TypeError means a value is used in an incompatible way, such as accessing a property of null. Read the first console error, identify the line, and check the surrounding code. Change one thing at a time and rerun. A logic bug may produce a wrong value without an exception.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const price=5;\nconst count=3;\nconsole.log({price,count});\ndocument.querySelector('#out').textContent=price*count;"
      },
      "task": "Fix the starter's misspelled count variable so the output is 15.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const price=5;\nconst count=3;\ndocument.querySelector('#out').textContent=price*cout;"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "15"
        }
      ],
      "questions": [
        [
          "Which often indicates an unknown variable?",
          [
            "ReferenceError",
            "CSS rule",
            "HTML doctype",
            "A comment"
          ],
          0
        ],
        [
          "Which is a syntax error example?",
          [
            "Missing closing quote",
            "Correct addition",
            "Valid CSS",
            "An accurate output"
          ],
          0
        ],
        [
          "What is a logic bug?",
          [
            "Wrong behavior even if code runs",
            "Always a missing file",
            "A browser installer",
            "Only a network error"
          ],
          0
        ],
        [
          "What should you inspect first when debugging?",
          [
            "The first relevant console error",
            "The wallpaper",
            "The operating system clock",
            "The file icon"
          ],
          0
        ]
      ]
    },
    {
      "title": "Design tests: normal, boundary and invalid",
      "teach": "A test describes an input and expected result. Normal tests check typical use. Boundary tests check limits such as zero or the largest accepted value. Invalid tests check rejection. For divide(a,b), use (6,2)→3, (0,2)→0 and (1,0)→Error. Test both degrees and radians. Test a function directly before testing the UI.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function divide(a,b){return b===0?'Error':a/b;}\nconst cases=[[6,2,3],[0,2,0],[1,0,'Error']];\nconst passed=cases.every(([a,b,expected])=>divide(a,b)===expected);\ndocument.querySelector('#out').textContent=passed;"
      },
      "task": "Complete a square-root function and three tests for 9, 0 and -4. Display true only if all pass.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function root(x){ /* implement */ }\nconst tests=[[9,3],[0,0],[-4,'Error']];\n// Check tests"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "true"
        }
      ],
      "questions": [
        [
          "Which is a boundary test for factorial?",
          [
            "0!",
            "Only 5!",
            "Only 7!",
            "A random valid value"
          ],
          0
        ],
        [
          "Which is an invalid division case?",
          [
            "1/0",
            "6/2",
            "0/2",
            "8/4"
          ],
          0
        ],
        [
          "What does every() return if all callbacks pass?",
          [
            "true",
            "An array",
            "A string",
            "undefined"
          ],
          0
        ],
        [
          "Why test invalid cases?",
          [
            "Confirm useful error handling",
            "Avoid all normal tests",
            "Change page colors",
            "Delete the calculator"
          ],
          0
        ]
      ]
    },
    {
      "title": "Test decimals and handle non-finite values",
      "teach": "Use a tolerance for floating-point results. A relative comparison such as Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(b)) works for many ordinary calculator values. Number.isFinite excludes NaN and infinities. A calculator should not display Infinity or NaN as a successful result. Keep full numeric precision internally and round only for display when needed.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function near(a,b){return Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(b));}\ndocument.querySelector('#out').textContent=near(0.1+0.2,0.3);"
      },
      "task": "Define near(a,b) with a tolerance and display whether 0.1+0.2 is near 0.3.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Define near and test"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "true"
        }
      ],
      "questions": [
        [
          "What is a good decimal comparison?",
          [
            "Compare difference with tolerance",
            "Always use exact ===",
            "Convert to CSS",
            "Never test fractions"
          ],
          0
        ],
        [
          "Which rejects NaN and Infinity?",
          [
            "Number.isFinite",
            "String()",
            "Math.abs alone",
            "Number() alone"
          ],
          0
        ],
        [
          "When should display rounding happen?",
          [
            "After calculation",
            "Before every arithmetic step",
            "Before parsing input always",
            "Never when formatting"
          ],
          0
        ],
        [
          "Why may 0.1+0.2 differ from 0.3 exactly?",
          [
            "Binary floating-point representation",
            "HTML case sensitivity",
            "A CSS font",
            "A browser folder"
          ],
          0
        ]
      ]
    },
    {
      "title": "Build a calculator interface in parts",
      "teach": "Separate HTML controls, CSS layout and JS logic. Start with labeled inputs and a result output. Give controls IDs and operation buttons data-op attributes. Read values, validate, call a pure calculation function, and display results. Avoid eval. Build one operation first, test it, then add more. Use native buttons and visible focus. The final project requires 16 operations; this page practices only one.",
      "example": {
        "html": "<label for=\"a\">A</label><input id=\"a\" value=\"2\"><label for=\"b\">B</label><input id=\"b\" value=\"3\"><button id=\"add\" data-op=\"add\">Add</button><output id=\"out\"></output>",
        "css": "label { display:block; } button { margin:8px; }",
        "js": "function add(a,b){return a+b;}\ndocument.querySelector('#add').onclick=()=>{const a=Number(document.querySelector('#a').value);const b=Number(document.querySelector('#b').value);document.querySelector('#out').textContent=add(a,b);};"
      },
      "task": "Make a button #multiply with data-op=multiply calculate the product of the two inputs (4 and 5) and display 20.",
      "starter": {
        "html": "<label for=\"a\">A</label><input id=\"a\" value=\"4\"><label for=\"b\">B</label><input id=\"b\" value=\"5\"><button id=\"multiply\">Multiply</button><output id=\"out\"></output>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "#multiply",
          "kind": "attr",
          "property": "data-op",
          "value": "multiply"
        },
        {
          "selector": "#out",
          "kind": "text",
          "value": "20",
          "click": "#multiply"
        }
      ],
      "questions": [
        [
          "Why give operation buttons data-op values?",
          [
            "Identify the operation in code",
            "Change file extensions",
            "Automatically compute all math",
            "Hide labels"
          ],
          0
        ],
        [
          "Which is preferable for calculator controls?",
          [
            "Native buttons and labels",
            "Only unlabeled divs",
            "Only images",
            "Only headings"
          ],
          0
        ],
        [
          "Which layer contains calculation logic?",
          [
            "JavaScript",
            "CSS",
            "HTML alone",
            "A PNG"
          ],
          0
        ],
        [
          "What should happen after calculation?",
          [
            "Update the result display",
            "Delete the page",
            "Reinstall the editor",
            "Open an unrelated tab"
          ],
          0
        ]
      ]
    },
    {
      "title": "Project checklist and maintainability",
      "teach": "Before submitting, make sure the scientific calculator includes all 16 operations, degree/radian mode, clear input labels, a result display and safe validation. Use descriptive names, small functions, consistent formatting and comments for non-obvious decisions. Test one operation at a time, then combinations and errors. A code review checks behavior, readability and accessibility. The final exam becomes available only after the calculator passes its checks.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const operations=['add','subtract','multiply','divide'];\nconst supported=operations.includes('multiply');\ndocument.querySelector('#out').textContent=supported;"
      },
      "task": "Use an operations array containing add, subtract, multiply, divide and sqrt. Display whether it includes sqrt.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const operations=[];\n// Add names and check"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "true"
        }
      ],
      "questions": [
        [
          "When does the degree final exam unlock?",
          [
            "After the calculator passes",
            "After opening the first lesson",
            "After downloading VS Code",
            "After changing a CSS color"
          ],
          0
        ],
        [
          "What is a helpful variable name?",
          [
            "totalPrice",
            "x for every variable",
            "123",
            "let"
          ],
          0
        ],
        [
          "Which belongs in a code review?",
          [
            "Behavior, readability and accessibility",
            "Only font color",
            "Only filename length",
            "Only browser brand"
          ],
          0
        ],
        [
          "Why build one operation at a time?",
          [
            "Find errors in smaller changes",
            "Prevent all possible bugs",
            "Avoid testing",
            "Make the exam shorter"
          ],
          0
        ]
      ]
    }
  ]
];
