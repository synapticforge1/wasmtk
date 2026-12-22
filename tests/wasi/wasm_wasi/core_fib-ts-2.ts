// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
export function fib(num:number): number {
  let a: number = 0;
  let b: number = 1;
  let temp: number = 0;

  while (num > 0) {
    temp = a;
    a = a + b;
    b = temp;
    num -= 1;
  }
  return a
}

(function main():void{
  console.log(`Fibonacci result is: ${fib(10)}`);
}).call(this);