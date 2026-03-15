import { ComposeConfig } from "../../types";
import { RESTART_ON_FAILURE } from "../lib/constants";

export const PODMAN_DEFAULT_COMPOSE: ComposeConfig = {
    name: "winboat",
    volumes: {
        data: null,
    },
    services: {
        windows: {
            image: "ghcr.io/dockur/windows:5.14",
            container_name: "WinBoat",
            environment: {
                VERSION: "11",
                RAM_SIZE: "4G",
                CPU_CORES: "4",
                DISK_SIZE: "64G",
                USERNAME: "MyWindowsUser",
                PASSWORD: "MyWindowsPassword",
                HOME: "${HOME}",
                LANGUAGE: "English",
                NETWORK: "Y",
                USER_PORTS: "7148",
                HOST_PORTS: "7149",
                ARGUMENTS: "-qmp tcp:0.0.0.0:7149,server,wait=off",
            },
            cap_add: ["NET_ADMIN"],
            ports: [
                "127.0.0.1::8006", // VNC Web Interface
                "127.0.0.1::7148", // Winboat Guest Server API
                "127.0.0.1::7149", // QEMU QMP Port
                "127.0.0.1::3389/tcp", // RDP
                "127.0.0.1::3389/udp", // RDP
            ],
            stop_grace_period: "120s",
            restart: RESTART_ON_FAILURE,
            privileged: true,
            volumes: [
                "data:/storage",
                "${HOME}:/shared",
                "/dev/bus/usb:/dev/bus/usb", // QEMU Dynamic USB Passthrough
                "./oem:/oem",
            ],
            devices: ["/dev/kvm"],
            sysctls: ["net.ipv4.ip_forward=1"],
            // Workaround: Podman rootless with pasta injects port-mapped traffic as locally-generated,
            // which traverses the OUTPUT chain, not PREROUTING. dockur's configureNAT() only sets
            // PREROUTING rules, so port forwarding to the VM breaks. We add OUTPUT chain DNAT rules
            // to fix this. See: https://github.com/dockur/windows/issues/952
            post_start: [
                {
                    command:
                        '/bin/sh -c \'for i in $(seq 1 30); do VM_IP=$(iptables -t nat -L PREROUTING -n 2>/dev/null | grep -oP "to:\\K[0-9.]+" | head -1); if [ -n "$VM_IP" ]; then iptables -t nat -I OUTPUT -p tcp --dport 7148 -j DNAT --to-destination $VM_IP:7148; iptables -t nat -I OUTPUT -p tcp --dport 3389 -j DNAT --to-destination $VM_IP:3389; iptables -t nat -I OUTPUT -p udp --dport 3389 -j DNAT --to-destination $VM_IP:3389; exit 0; fi; sleep 2; done\'',
                    user: "root",
                },
            ],
        },
    },
};
