export const LANGUAGE_PAGES = [
  [
    {
      "title": "Variables: named places for values",
      "teach": "A variable is a name referring to a value. Use const when the name will not be reassigned, and let when it will. Both are block-scoped. Write const price = 5; to declare and initialize a name. = assigns, not compares. Names are case-sensitive and cannot start with a digit. A descriptive name such as totalPrice is easier to read than x. A declaration without an initial value (let score;) has undefined until assigned.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const price = 5;\nlet quantity = 2;\nquantity = 3;\ndocument.querySelector('#out').textContent = price * quantity;"
      },
      "task": "Declare const price = 4 and let quantity = 2. Reassign quantity to 5. Display the product (20).",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const price = 4;\nlet quantity = 2;\n// Reassign and display"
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
          "Which allows reassignment?",
          [
            "let",
            "const",
            "return",
            "function"
          ],
          0
        ],
        [
          "What does = do?",
          [
            "Assigns a value",
            "Tests strict equality",
            "Multiplies",
            "Ends a block"
          ],
          0
        ],
        [
          "Which name is valid?",
          [
            "totalPrice",
            "2price",
            "total-price",
            "let"
          ],
          0
        ],
        [
          "What is let x; before assignment?",
          [
            "undefined",
            "0",
            "false",
            "empty array"
          ],
          0
        ]
      ]
    },
    {
      "title": "Numbers and arithmetic",
      "teach": "JavaScript Number represents integers and decimals. + adds, - subtracts, * multiplies, / divides, % gives remainder and ** raises a number to a power. Multiplication and division happen before addition; parentheses change precedence. Decimal arithmetic can have small representation errors. Use parentheses to make your intent clear.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const total = (3 + 5) * 2;\ndocument.querySelector('#out').textContent = total;"
      },
      "task": "Calculate 2 ** 4 + 17 % 5 and display 18. Use operators rather than writing the answer.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const result = 0;\ndocument.querySelector('#out').textContent = result;"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "18"
        }
      ],
      "questions": [
        [
          "What is 2 ** 4?",
          [
            "16",
            "8",
            "6",
            "24"
          ],
          0
        ],
        [
          "What is 17 % 5?",
          [
            "2",
            "3",
            "12",
            "0"
          ],
          0
        ],
        [
          "What is 2 + 3 * 4?",
          [
            "14",
            "20",
            "24",
            "9"
          ],
          0
        ],
        [
          "What changes arithmetic order?",
          [
            "Parentheses",
            "Spaces alone",
            "A comment",
            "A string quote"
          ],
          0
        ]
      ]
    },
    {
      "title": "Strings and template literals",
      "teach": "Strings hold text. Use matching single or double quotes, or backticks for a template literal. + concatenates strings. A template literal can insert an expression with ${name}. A string's length counts its UTF-16 code units; ordinary ASCII characters each count as one. String values are immutable: methods such as toUpperCase return new strings.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const name = 'Reef';\nconst message = `Hello, ${name}!`;\ndocument.querySelector('#out').textContent = message;"
      },
      "task": "Declare a variable name with value Alex. Use it to produce Welcome, Alex! in the output.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const name = 'Alex';\n// Build the message"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "Welcome, Alex!"
        }
      ],
      "questions": [
        [
          "What does '5' + '2' produce?",
          [
            "'52'",
            "7",
            "10",
            "NaN"
          ],
          0
        ],
        [
          "What surrounds a template literal?",
          [
            "Backticks",
            "Square brackets",
            "Angle brackets",
            "Curly braces alone"
          ],
          0
        ],
        [
          "What is 'cat'.length?",
          [
            "3",
            "2",
            "0",
            "4"
          ],
          0
        ],
        [
          "What does toUpperCase return?",
          [
            "A new uppercase string",
            "A number",
            "A CSS rule",
            "A mutable character array"
          ],
          0
        ]
      ]
    },
    {
      "title": "Conversions and data types",
      "teach": "Numbers, strings, booleans, null and undefined are distinct types or values. typeof reports a type (null has a historical typeof result of object). Number('12') produces 12, but Number('abc') produces NaN. Number('') produces 0, so check empty input first. String(12) makes text. Number.isFinite checks a finite numeric value without coercing strings.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const raw = '12';\nconst n = Number(raw);\ndocument.querySelector('#out').textContent = n + 3;"
      },
      "task": "Convert raw = '15' to a number, multiply by 2 and display 30.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const raw = '15';\n// Convert and calculate"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "30"
        }
      ],
      "questions": [
        [
          "What does Number('12') return?",
          [
            "12",
            "'12'",
            "NaN",
            "0"
          ],
          0
        ],
        [
          "What does Number('abc') return?",
          [
            "NaN",
            "0",
            "abc",
            "false"
          ],
          0
        ],
        [
          "What does typeof true return?",
          [
            "boolean",
            "number",
            "string",
            "undefined"
          ],
          0
        ],
        [
          "What does Number('') return?",
          [
            "0",
            "NaN",
            "1",
            "null"
          ],
          0
        ]
      ]
    },
    {
      "title": "Console, comments and a small price calculator",
      "teach": "Use console.log to inspect values. // begins a line comment and /* ... */ a block comment. Comments explain why code exists. Split a problem into input, calculation and output. For a price calculator, compute subtotal, discount and final total as named values. Use toFixed(2) when displaying currency; it returns a string, so keep the numeric total separately.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const price = 8;\nconst count = 3;\nconst subtotal = price * count;\nconst total = subtotal * 0.9;\nconsole.log({subtotal,total});\ndocument.querySelector('#out').textContent = total.toFixed(2);"
      },
      "task": "Compute 4 items at 7.50 each with a 20% discount. Display 24.00.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const price = 7.5;\nconst count = 4;\n// Calculate the total"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "24.00"
        }
      ],
      "questions": [
        [
          "What does toFixed(2) return?",
          [
            "A string",
            "A boolean",
            "An object",
            "An array"
          ],
          0
        ],
        [
          "How do you start a line comment?",
          [
            "//",
            "##",
            "<!--",
            "**"
          ],
          0
        ],
        [
          "Where can you inspect console.log output?",
          [
            "Console",
            "CSS selector",
            "Image alt",
            "Folder name"
          ],
          0
        ],
        [
          "How do you calculate a 20% discount?",
          [
            "subtotal * 0.8",
            "subtotal * 20",
            "subtotal + 0.2",
            "subtotal / 0.8"
          ],
          0
        ]
      ]
    }
  ],
  [
    {
      "title": "Comparisons and boolean values",
      "teach": "Comparisons return true or false. === checks equality without converting types; !== checks inequality. >, <, >= and <= compare values. Use === rather than == when you don't intend coercion. Be careful: = assigns a value. A condition uses the resulting boolean to decide what runs.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const score = 80;\ndocument.querySelector('#out').textContent = score >= 75;"
      },
      "task": "Declare age 18 and display the result of age >= 18.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const age = 18;\n// Compare"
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
          "What is 5 === '5'?",
          [
            "false",
            "true",
            "5",
            "NaN"
          ],
          0
        ],
        [
          "Which means not strictly equal?",
          [
            "!==",
            "=",
            "<=",
            "=>"
          ],
          0
        ],
        [
          "What is 7 >= 7?",
          [
            "true",
            "false",
            "7",
            "undefined"
          ],
          0
        ],
        [
          "What type is a comparison result?",
          [
            "boolean",
            "string always",
            "array",
            "CSS"
          ],
          0
        ]
      ]
    },
    {
      "title": "If, else if and else",
      "teach": "if (condition) { ... } runs a block only if the condition is true. else runs when it is false. else if adds another condition. Conditions are checked in order and only the first matching branch runs. Braces make the code clear even when a block contains one statement. For grades, check the highest threshold first.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const score = 84;\nlet grade;\nif (score >= 90) { grade = 'A'; }\nelse if (score >= 80) { grade = 'B'; }\nelse { grade = 'Retry'; }\ndocument.querySelector('#out').textContent = grade;"
      },
      "task": "Use if/else if/else to assign A for 90+, B for 80+, otherwise Retry. With score 93 display A.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const score = 93;\nlet grade;\n// Decide and display"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "A"
        }
      ],
      "questions": [
        [
          "Which runs when if is false and no earlier branch matches?",
          [
            "else",
            "const",
            "return always",
            "script"
          ],
          0
        ],
        [
          "Why check 90 before 80?",
          [
            "90 also satisfies 80",
            "80 is larger",
            "CSS needs it",
            "Strings cannot compare"
          ],
          0
        ],
        [
          "What encloses an if block?",
          [
            "Curly braces",
            "Angle brackets",
            "Quotes only",
            "Square brackets"
          ],
          0
        ],
        [
          "How many matching branches of if/else if/else run?",
          [
            "At most one",
            "All of them",
            "Always two",
            "None"
          ],
          0
        ]
      ]
    },
    {
      "title": "AND, OR and NOT",
      "teach": "&& means logical AND: both conditions must be truthy. || means logical OR: at least one must be truthy. ! negates a value. && and || short-circuit, so the right side may not run. Use parentheses to clarify complex conditions. To test a number in a closed range, use n >= min && n <= max, not a chained mathematical comparison.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const n = 7;\nconst valid = n >= 1 && n <= 10;\ndocument.querySelector('#out').textContent = valid;"
      },
      "task": "Check whether n = 12 is within 1 to 10 inclusive. Display false.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const n = 12;\n// Check the range"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "false"
        }
      ],
      "questions": [
        [
          "What does && mean?",
          [
            "AND",
            "OR",
            "NOT",
            "Assignment"
          ],
          0
        ],
        [
          "What is true || false?",
          [
            "true",
            "false",
            "0",
            "NaN"
          ],
          0
        ],
        [
          "What is !true?",
          [
            "false",
            "true",
            "1",
            "undefined"
          ],
          0
        ],
        [
          "Which checks 1 through 10 inclusive?",
          [
            "n >= 1 && n <= 10",
            "n >= 1 || n <= 10",
            "1 <= n <= 10",
            "n === 1 && n === 10"
          ],
          0
        ]
      ]
    },
    {
      "title": "Validate inputs before calculating",
      "teach": "Form input values are strings. Trim whitespace with trim(), reject blank values, convert with Number(), then check Number.isFinite. For a domain rule, test limits as well. Division by zero produces Infinity or NaN rather than a useful answer; reject it. Return an understandable message instead of an invalid number.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const raw = '';\nconst n = Number(raw);\nconst valid = raw.trim() !== '' && Number.isFinite(n);\ndocument.querySelector('#out').textContent = valid ? n : 'Error';"
      },
      "task": "Validate raw = 'abc' with the rules above. Display Error.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const raw = 'abc';\n// Validate and display"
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
          "Why check blanks before Number()?",
          [
            "Blank strings can become zero",
            "Blank strings always throw",
            "They always become 1",
            "They become CSS"
          ],
          0
        ],
        [
          "Which tests a finite number?",
          [
            "Number.isFinite(n)",
            "n.length",
            "Math.round(n)",
            "typeof n === 'string'"
          ],
          0
        ],
        [
          "Which is not a finite number?",
          [
            "Infinity",
            "2",
            "-3",
            "0"
          ],
          0
        ],
        [
          "What is trim() used for?",
          [
            "Removing leading/trailing whitespace",
            "Rounding a number",
            "Deleting a DOM node",
            "Changing font"
          ],
          0
        ]
      ]
    },
    {
      "title": "Switch statements and conditional expressions",
      "teach": "switch compares an expression with case values. break exits a case and prevents fallthrough; default handles an unrecognized value. A conditional expression condition ? a : b chooses one of two values. Prefer an if statement for complex branches. A calculator operation is a good switch use case.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const op = 'add';\nlet result;\nswitch (op) {\n  case 'add': result = 4 + 2; break;\n  case 'subtract': result = 4 - 2; break;\n  default: result = 'Error';\n}\ndocument.querySelector('#out').textContent = result;"
      },
      "task": "Use switch to support add and multiply. Set op to multiply and calculate 4 * 3, displaying 12.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const op = 'multiply';\nlet result;\n// Write switch"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "12"
        }
      ],
      "questions": [
        [
          "What stops a switch case falling through?",
          [
            "break",
            "const",
            "else",
            "console.log"
          ],
          0
        ],
        [
          "What handles no matching case?",
          [
            "default",
            "finally",
            "let",
            "head"
          ],
          0
        ],
        [
          "What is true ? 'yes' : 'no'?",
          [
            "'yes'",
            "'no'",
            "true",
            "undefined"
          ],
          0
        ],
        [
          "Which fits choosing among operation names?",
          [
            "switch",
            "CSS only",
            "doctype",
            "a comment"
          ],
          0
        ]
      ]
    }
  ],
  [
    {
      "title": "Write and call your first function",
      "teach": "A function is named reusable code. Declare function greet() { ... } then call greet(). The declaration does not run its body on its own. Parentheses hold parameters or arguments. Keep one purpose per function. Function names describe actions such as calculateTotal.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function greet() {\n  document.querySelector('#out').textContent = 'Hello!';\n}\ngreet();"
      },
      "task": "Declare and call a function named welcome that displays Welcome!.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Declare and call welcome"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "Welcome!"
        }
      ],
      "questions": [
        [
          "What calls a function named greet?",
          [
            "greet()",
            "function greet",
            "greet",
            "<greet>"
          ],
          0
        ],
        [
          "What is a purpose of a function?",
          [
            "Reuse a block of code",
            "Change file extension",
            "Style text without CSS",
            "Delete the browser"
          ],
          0
        ],
        [
          "Where does a function body go?",
          [
            "Inside braces",
            "Inside quotes",
            "In the title tag",
            "In a filename"
          ],
          0
        ],
        [
          "What happens when a function is declared but not called?",
          [
            "Its body does not execute just from declaration",
            "It always executes twice",
            "It becomes CSS",
            "It deletes variables"
          ],
          0
        ]
      ]
    },
    {
      "title": "Parameters, arguments and return",
      "teach": "A parameter is a name listed in the function declaration; an argument is the actual value passed. return sends a value to the caller and exits the function. Store or display the returned value. A function with no explicit return produces undefined. This lets you separate calculation from display.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function multiply(a, b) {\n  return a * b;\n}\nconst answer = multiply(6, 7);\ndocument.querySelector('#out').textContent = answer;"
      },
      "task": "Write add(a,b) returning the sum. Call add(12,8) and display 20.",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Define add and call it"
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
          "What is a parameter?",
          [
            "A named function input",
            "A CSS property",
            "A folder",
            "A DOM tag"
          ],
          0
        ],
        [
          "What does return do?",
          [
            "Exits with a result",
            "Repeats the function",
            "Creates a file",
            "Starts an event"
          ],
          0
        ],
        [
          "What does a function without return produce?",
          [
            "undefined",
            "0 always",
            "null always",
            "true"
          ],
          0
        ],
        [
          "What is 8 in add(12,8)?",
          [
            "An argument",
            "A selector",
            "A declaration",
            "A comment"
          ],
          0
        ]
      ]
    },
    {
      "title": "Scope and local variables",
      "teach": "Scope determines where a name can be accessed. A let or const inside a block is unavailable outside it. Parameters and variables declared inside a function are local to it. A function can read outer variables, but avoid relying on hidden state for calculations. Pass needed data as arguments. Two functions can each have a local variable named total.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function tax(price) {\n  const rate = 0.1;\n  return price * rate;\n}\ndocument.querySelector('#out').textContent = tax(50);"
      },
      "task": "Write a function discounted(price) with local const rate = 0.2 and return price * (1-rate). Display discounted(50).",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Function with local rate"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "40"
        }
      ],
      "questions": [
        [
          "Where is a parameter accessible?",
          [
            "Inside its function",
            "Every file automatically",
            "Only CSS",
            "Only the browser title"
          ],
          0
        ],
        [
          "Can const declared in an if block be used outside that block?",
          [
            "Not normally",
            "Always",
            "Only on Windows",
            "Only if it is numeric"
          ],
          0
        ],
        [
          "Why pass arguments instead of relying on globals?",
          [
            "Make inputs explicit",
            "Increase font size",
            "Prevent all browser errors",
            "Remove return values"
          ],
          0
        ],
        [
          "Which declarations are block-scoped?",
          [
            "let and const",
            "HTML and CSS",
            "console only",
            "return only"
          ],
          0
        ]
      ]
    },
    {
      "title": "Function expressions and arrow functions",
      "teach": "A function can be stored in a const: const square = function(n) { return n*n; };. An arrow function is another form: const square = n => n*n;. With an expression body it returns implicitly; with braces you must use return. Arrow functions differ in this binding, but for these calculations either form works. Use the clearest one.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "const square = n => n * n;\ndocument.querySelector('#out').textContent = square(9);"
      },
      "task": "Use an arrow function double = n => n * 2. Display double(13).",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Write an arrow function"
      },
      "checks": [
        {
          "selector": "#out",
          "kind": "text",
          "value": "26"
        }
      ],
      "questions": [
        [
          "Which arrow returns n*n implicitly?",
          [
            "n => n*n",
            "n => { n*n; }",
            "n = n*n",
            "function => n"
          ],
          0
        ],
        [
          "What is needed with an arrow block body to return a value?",
          [
            "return",
            "break",
            "style",
            "href"
          ],
          0
        ],
        [
          "What stores a function value?",
          [
            "const square = n => n*n",
            "<square>",
            "square.css",
            "return const"
          ],
          0
        ],
        [
          "What is double(13) if double returns n*2?",
          [
            "26",
            "15",
            "169",
            "13"
          ],
          0
        ]
      ]
    },
    {
      "title": "Pure functions, defaults and reusable calculators",
      "teach": "A pure calculation function uses its inputs and returns a result without modifying the DOM or external state. It can be tested by calling it with known inputs. A default parameter supplies a value when an argument is omitted or undefined. Handle invalid inputs explicitly. Compose functions: one validates, another calculates, a third displays.",
      "example": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "function divide(a, b = 1) {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return 'Error';\n  return a / b;\n}\ndocument.querySelector('#out').textContent = divide(12, 3);"
      },
      "task": "Write divide(a,b) returning Error when b is zero. Display divide(12,0).",
      "starter": {
        "html": "<p id=\"out\"></p>",
        "css": "",
        "js": "// Define a safe division function"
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
          "What is a pure calculation function?",
          [
            "Same inputs give same result, without side effects",
            "Always modifies HTML",
            "Always changes global variables",
            "Always calls console.log"
          ],
          0
        ],
        [
          "What is b in function f(a,b=1) when omitted?",
          [
            "1",
            "0",
            "undefined",
            "NaN"
          ],
          0
        ],
        [
          "Why separate calculation and display?",
          [
            "Makes calculation easy to test",
            "Makes CSS invalid",
            "Removes all functions",
            "Changes file paths"
          ],
          0
        ],
        [
          "What should safe divide(12,0) return here?",
          [
            "Error",
            "Infinity",
            "12",
            "0"
          ],
          0
        ]
      ]
    }
  ]
];
