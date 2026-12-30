//! Run the verifier under the node's claim admission and metering profile.
use psizam::admission::admit_with;
use psizam::engine::{
    claim_draws, host_imports, EngineOptions, EntryPoint, FloatProfile, Host, HostContext,
    HostError, HostResult, InstanceLimits, Ptr, Runtime, Scope, Span, VmOptions,
};
use std::{env, fs, path::PathBuf, time::Instant};

#[derive(Default)]
struct Witness {
    result: Vec<u8>,
    abort: Vec<u8>,
}

macro_rules! refuse {
    ($( $method:ident ( $($arg:ident : $ty:ty),* ) -> $ret:ty; )*) => {
        $( fn $method(_: &mut HostContext<'_, Self>, $(_: $ty),*) -> HostResult<$ret> {
            Err(HostError::new(std::io::Error::other(stringify!($method))))
        } )*
    };
}

impl Host for Witness {
    fn abort_message(cx: &mut HostContext<'_, Self>, text: Span) -> HostResult<()> {
        let (memory, host) = cx.memory_and_host();
        host.abort = memory.slice(text)?.to_vec();
        Err(HostError::new(std::io::Error::other("abort")))
    }

    fn set_retval(cx: &mut HostContext<'_, Self>, data: Span) -> HostResult<()> {
        assert!(cx.charge_gas(claim_draws::CALL + u64::from(data.len) * claim_draws::BYTE_COPIED));
        let (memory, host) = cx.memory_and_host();
        host.result = memory.slice(data)?.to_vec();
        Ok(())
    }

    refuse! {
        call(sender:u64,service:u64,method:u64,args:Span,flags:u64,dest:u32,dest_size:i32)->i64;
        get_result(dest: u32, dest_size: i32, offset: u32) -> i64;
        write_console(text: Span) -> ();
        clock_time_get(id: u32, time: Ptr<u64>) -> i32;
        get_random(dest: Span) -> ();
        set_max_cpu_time(nanoseconds: u64) -> ();
        kv_open(db: u32, prefix: Span, mode: u32) -> u32;
        kv_open_at(handle: u32, prefix: Span, mode: u32) -> u32;
        kv_close(handle: u32) -> ();
        export_handles(data: Span) -> ();
        import_handles(dest: u32, dest_size: i32) -> i64;
        kv_put(handle: u32, key: Span, value: Span, flags: u32) -> i64;
        kv_remove(handle: u32, key: Span) -> ();
        kv_remove_range(handle: u32, lower: Span, upper: Span, flags: u32, max_rows: u32) -> i64;
        kv_get(handle: u32, key: Span, dest: u32, dest_size: i32, offset: u32) -> i64;
        kv_scan(handle: u32, lower: Span, upper: Span, flags: u32, dest: u32, dest_size: i32, max_rows: u32, max_value: u32) -> i64;
        kv_get_storage_usage(dest: u32, dest_size: i32) -> i64;
        checkout_subjective() -> ();
        commit_subjective() -> bool;
        abort_subjective() -> ();
        socket_open(args: Span) -> i32;
        socket_send(fd: i32, message: Span, flags: u32) -> i32;
        socket_set_flags(fd: i32, mask: u32, value: u32) -> i32;
        read_file(path: Span, dest: u32, dest_size: i32) -> i64;
        emit_event(kind: u32, event: Span) -> ();
        file_append(name: Span, data: Span) -> i32;
        file_commit(pending: Span, name: Span) -> i32;
        file_remove(name: Span, pending: u32) -> i32;
        file_size(name: Span, pending: u32) -> i64;
        file_read(name: Span, offset: u64, dest: u32, dest_size: i32) -> i64;
        socket_subscribe(fd: i32, subscription: Span) -> i32;
        events_region(region: Span) -> u32;
        events_wait(region: Span, consumed: u32) -> u32;
        vault(request: Span) -> u32;
        index_event(gas: u64, thread: u32, service: u64, key: Span, value: Span, flags: u32) -> u32;
        index_set_root(root: Span) -> ();
        index_gas_stated() -> u64;
        get_sequence() -> u64;
        get_called_services(dest: u32, dest_size: i32) -> i64;
        sha256(data: Span, out: Ptr<[u8; 32]>) -> ();
    }
}

fn main() {
    let mut args = env::args_os().skip(1);
    let wasm = fs::read(args.next().expect("verifier Wasm")).unwrap();
    let fixtures = PathBuf::from(args.next().expect("PSSZ fixture directory"));
    let method: u64 = fs::read_to_string(fixtures.join("method"))
        .unwrap()
        .parse()
        .unwrap();
    let options = VmOptions {
        max_pages: 8,
        ..VmOptions::default()
    };
    let admitted = admit_with(&wasm, &options, 0, Scope::Chain).unwrap();
    let runtime = Runtime::new(
        EngineOptions::unpooled(FloatProfile::Strict, false).metered_every_operator(),
        &host_imports::<Witness>().unwrap(),
    )
    .unwrap();
    let module = runtime
        .engine()
        .compile_metered(&wasm, &admitted.costs, None)
        .unwrap();
    const STACK: usize = 65536;
    const SETUP: u64 = 1_000_000;
    const LIMIT: u64 = 1 << 32;
    for file in ["send", "withdraw"] {
        for corrupted in [false, true] {
            let mut bytes = fs::read(fixtures.join(format!("{file}.pssz"))).unwrap();
            if corrupted {
                let last = bytes.len() - 32;
                bytes[last] ^= 1;
            }
            let mut instance = runtime
                .instantiate(&module, Witness::default(), InstanceLimits::of(&options))
                .unwrap();
            instance.memory_mut()[..STACK].fill(0xa5);
            instance.set_fuel(LIMIT);
            let start = Instant::now();
            instance.init(options.max_stack_bytes, 0).unwrap();
            let ptr = instance.alloc(bytes.len() as u32).unwrap() as usize;
            instance.memory_mut()[ptr..ptr + bytes.len()].copy_from_slice(&bytes);
            let result = instance.enter(
                EntryPoint::Called,
                &[0, 0, method, ptr as u64, bytes.len() as u64],
            );
            let elapsed = start.elapsed();
            if corrupted {
                assert!(result.is_err());
                assert_eq!(
                    instance.host().abort,
                    b"invalid commitment transition proof"
                );
            } else {
                result.unwrap();
                assert_eq!(instance.host().result, [1]);
            }
            let pages = instance.memory().len() as u64 / claim_draws::PAGE_BYTES;
            let stack = STACK
                - instance.memory()[..STACK]
                    .iter()
                    .position(|&x| x != 0xa5)
                    .unwrap();
            let units = LIMIT - instance.fuel().unwrap();
            let gas = units + SETUP + pages * (SETUP / claim_draws::PAGES_A_SETUP);
            assert!(gas < LIMIT);
            assert!(stack < STACK / 2);
            println!("{file} altered={corrupted} args={} stack={stack} pages={pages} units={units} default_gas={gas} elapsed={elapsed:?}",bytes.len());
        }
    }
}
