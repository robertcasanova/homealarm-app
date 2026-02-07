## Protect local network

Disable device access to local network but allow internet connectivity

iptables -I FORWARD -m mac --mac-source [MAC_ADDRESS] -d 192.168.50.1 -j ACCEPT
iptables -I FORWARD -s 192.168.50.1 -m mac --mac-source [MAC_ADDRESS] -j ACCEPT
iptables -I FORWARD -m mac --mac-source [MAC_ADDRESS] -d 192.168.50.0/24 -j DROP