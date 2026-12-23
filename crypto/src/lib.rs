//! A thin WebAssembly door to the ML-DSA-44 code from github.com/anthropics/crypto-notes
//! (notes/000001-threshold-ml-dsa/code/common/mldsa). No cryptography is written here: this file only
//! moves bytes in and out. The page writes inputs to the buffer, calls a function, and reads the output.
#![no_std]
use core::ptr::addr_of_mut;
use mldsa::Set;
use zeroize::Zeroize;

const SET: Set = Set::MlDsa44;
const PK: usize = 1312;
const SK: usize = 2560;
const SIG: usize = 2420;
const MAX_CTX: usize = 255;
const MAX_MSG: usize = 8192;

#[repr(C)]
struct Io {
    seed: [u8; 32],
    rnd: [u8; 32],
    pk: [u8; PK],
    sk: [u8; SK],
    sig: [u8; SIG],
    ctx: [u8; MAX_CTX],
    msg: [u8; MAX_MSG],
}
static mut IO: Io = Io {
    seed: [0; 32], rnd: [0; 32], pk: [0; PK], sk: [0; SK], sig: [0; SIG], ctx: [0; MAX_CTX], msg: [0; MAX_MSG],
};

fn io() -> &'static mut Io {
    // SAFETY: WebAssembly here is single-threaded and no export calls another while holding this.
    unsafe { &mut *addr_of_mut!(IO) }
}

/// Address of the buffer; fields follow in the order of `Io`.
#[unsafe(no_mangle)]
pub extern "C" fn io_ptr() -> *mut u8 {
    addr_of_mut!(IO).cast()
}

/// seed -> pk, sk (FIPS 204, Algorithm 6)
#[unsafe(no_mangle)]
pub extern "C" fn keygen() -> u32 {
    let b = io();
    mldsa::keygen(SET, &b.seed, &mut b.pk, &mut b.sk) as u32
}

/// sk, ctx, msg, rnd -> sig (Algorithm 2)
#[unsafe(no_mangle)]
pub extern "C" fn sign(ctx_len: usize, msg_len: usize) -> u32 {
    let b = io();
    if ctx_len > MAX_CTX || msg_len > MAX_MSG {
        return 0;
    }
    mldsa::sign(SET, &b.sk, &b.ctx[..ctx_len], &b.msg[..msg_len], &b.rnd, &mut b.sig) as u32
}

/// pk, ctx, msg, sig -> 1 if valid (Algorithm 3)
#[unsafe(no_mangle)]
pub extern "C" fn verify(ctx_len: usize, msg_len: usize) -> u32 {
    let b = io();
    if ctx_len > MAX_CTX || msg_len > MAX_MSG {
        return 0;
    }
    mldsa::verify(SET, &b.pk, &b.ctx[..ctx_len], &b.msg[..msg_len], &b.sig) as u32
}

/// Clears every secret and input from the buffer.
#[unsafe(no_mangle)]
pub extern "C" fn wipe() {
    let b = io();
    b.seed.zeroize();
    b.rnd.zeroize();
    b.sk.zeroize();
    b.msg.zeroize();
}

#[cfg(target_arch = "wasm32")]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}
