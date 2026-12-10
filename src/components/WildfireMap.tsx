
import React, { useMemo, useState } from "react";
import { PanResponder, Platform, Pressable, Text, View } from "react-native";
import Svg, { Circle, Path, Rect, Text as SvgText } from "react-native-svg";
import { shelters, type Shelter } from "../data/demo";
import {
  evacuationZones,
  firePoint,
  homePoint,
  roadClosurePoint,
  zonePath,
} from "../data/mapZones";
import { Icon, IconButton, Button, Badge } from "./UI";
import { useTheme } from "../context/ThemeContext";

export type Marker = "fire" | "home" | "road" | string;

const labelFont = Platform.select({
  web: "system-ui, -apple-system, sans-serif",
  default: undefined,
});

// Keep the fictional map's cartographic colors consistent in both
// themes. The surrounding controls and detail cards use theme tokens.
const MAP = {
  background: "#E8EDE2",
  routeOutline: "#243746",
  route: "#176B83",
  label: "#43584A",
  roadLabel: "#526154",
  waterLabel: "#356777",
  markerOutline: "#243746",
  markerIcon: "#FFFFFF",
  home: "#285D78",
  fire: "#A52D2D",
  road: "#89510C",
  shelterAvailable: "#286346",
  shelterUnavailable: "#4D5D56",
} as const;

function createMapResponder(
  setOffset: React.Dispatch<
    React.SetStateAction<{ x: number; y: number }>
  >,
) {
  let last = { x: 0, y: 0 };

  return PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dx) + Math.abs(g.dy) > 6,

    onPanResponderGrant: () => {
      last = { x: 0, y: 0 };
    },

    onPanResponderMove: (_, g) => {
      const dx = g.dx - last.x;
      const dy = g.dy - last.y;

      last = { x: g.dx, y: g.dy };

      setOffset((o) => ({
        x: Math.max(-240, Math.min(240, o.x + dx)),
        y: Math.max(-240, Math.min(240, o.y + dy)),
      }));
    },
  });
}

export function WildfireMap({
  destination,
  preview = false,
}: {
  destination?: Shelter;
  preview?: boolean;
}) {
  const { styles, theme } = useTheme();

  const [zoom, setZoom] = useState(0.8);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<Marker | null>(null);
  const [width, setWidth] = useState(342);

  const pan = useMemo(() => createMapResponder(setOffset), []);

  const shelter = shelters.find((s) => s.id === selected);

  const markers = [
    {
      id: "home",
      ...homePoint,
      icon: "home" as const,
      color: MAP.home,
      label: "Saved home",
    },
    {
      id: "fire",
      ...firePoint,
      icon: "flame" as const,
      color: MAP.fire,
      label: "Oak Valley Wildfire",
    },
    {
      id: "road",
      ...roadClosurePoint,
      icon: "warning" as const,
      color: MAP.road,
      label: "Oak Valley Road closure",
    },
    ...shelters.map((s) => ({
      id: s.id,
      x: s.x,
      y: s.y,
      icon: "business" as const,
      color: s.available
        ? MAP.shelterAvailable
        : MAP.shelterUnavailable,
      label: s.name,
    })),
  ];

  const height = preview ? 285 : 380;

  const routePath = destination
    ? `M${homePoint.x} ${homePoint.y} L${homePoint.x} 375 L${destination.x} 375 L${destination.x} ${destination.y}`
    : "";

  return (
    <View style={{ gap: 12 }}>
      <View
        testID="interactive-map"
        accessibilityLabel="Simulated interactive map. Drag to pan or use the arrow controls."
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          height,
          borderRadius: 20,
          overflow: "hidden",
          backgroundColor: MAP.background,
          borderWidth: 1,
          borderColor: theme.border,
        }}
      >
        <View
          {...pan.panHandlers}
          style={{ position: "absolute", inset: 0 }}
        >
          <View
            style={{
              position: "absolute",
              left: width / 2 - 300 + offset.x,
              top: height / 2 - 300 + offset.y,
              width: 600,
              height: 600,
              transform: [{ scale: zoom }],
            }}
          >
            <Svg width={600} height={600} viewBox="0 0 600 600">
              <Rect
                width="600"
                height="600"
                fill={MAP.background}
              />

              <Path
                d="M0 0H600V100Q430 70 330 160T50 170Z"
                fill="#D0DEC8"
              />

              <Path
                d="M440 0Q380 140 490 260T600 580V0Z"
                fill="#CDDDC5"
              />

              <Path
                d="M0 440Q180 380 220 600H0Z"
                fill="#D4E2CB"
              />

              {[
                50, 90, 130, 175, 225, 275,
                325, 375, 425, 475, 525,
              ].map((n) => (
                <Path
                  key={n}
                  d={`M${n} 0 Q${n - 80} 180 ${n + 20} 260 T${n + 30} 600`}
                  stroke="#C5D6BD"
                  strokeWidth="1"
                  fill="none"
                />
              ))}

              <Path
                d="M-30 500Q180 490 210 420T370 390T620 410"
                stroke="#B7D3D9"
                strokeWidth="22"
                fill="none"
              />

              <Path
                d="M0 325H600M270 0V600M100 0V600M0 165H600M0 440H600M385 0V600"
                stroke="#D2D8CB"
                strokeWidth="18"
                fill="none"
              />

              <Path
                d="M0 325H600M270 0V600M100 0V600M0 165H600M0 440H600M385 0V600"
                stroke="#FCFCF5"
                strokeWidth="13"
                fill="none"
              />

              {evacuationZones.map((zone) => (
                <Path
                  key={zone.id}
                  d={zonePath(zone.points)}
                  fill={zone.fill}
                  fillOpacity={zone.fillOpacity}
                  stroke={zone.stroke}
                  strokeWidth="2"
                  strokeDasharray={zone.strokeDasharray}
                />
              ))}

              <SvgText
                x="140"
                y="280"
                fill={MAP.label}
                fontSize="11"
                letterSpacing="2"
              >
                OAK VALLEY
              </SvgText>

              <SvgText
                x="350"
                y="75"
                fill={MAP.label}
                fontSize="10"
                letterSpacing="2"
              >
                EASTERN RIDGE
              </SvgText>

              <SvgText
                x="130"
                y="150"
                fill={MAP.roadLabel}
                fontSize="9"
              >
                Meadow Avenue
              </SvgText>

              <SvgText
                x="300"
                y="345"
                fill={MAP.roadLabel}
                fontSize="9"
              >
                Oak Valley Road
              </SvgText>

              <SvgText
                x="335"
                y="465"
                fill={MAP.waterLabel}
                fontSize="10"
              >
                Valley Creek
              </SvgText>

              {destination && (
                <>
                  <Path
                    d={routePath}
                    stroke={MAP.routeOutline}
                    strokeWidth="11"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <Path
                    d={routePath}
                    stroke={MAP.route}
                    strokeWidth="6"
                    fill="none"
                    strokeDasharray="9 5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <Circle
                    cx={homePoint.x}
                    cy={homePoint.y}
                    r="7"
                    fill="#FFFFFF"
                    stroke={MAP.routeOutline}
                    strokeWidth="3"
                  />
                </>
              )}

              {evacuationZones.map((zone) => (
                <React.Fragment key={zone.id}>
                  <Rect
                    x={zone.label.x - 29}
                    y={zone.label.y - 15}
                    width="58"
                    height="30"
                    rx="8"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    stroke={zone.stroke}
                    strokeWidth="1.5"
                  />
                  <SvgText
                    x={zone.label.x}
                    y={zone.label.y - 2}
                    textAnchor="middle"
                    fill={zone.textColor}
                    fontSize="10"
                    fontWeight="800"
                    letterSpacing="0.5"
                    fontFamily={labelFont}
                  >
                    {`ZONE ${zone.id}`}
                  </SvgText>
                  <SvgText
                    x={zone.label.x}
                    y={zone.label.y + 10}
                    textAnchor="middle"
                    fill={zone.textColor}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily={labelFont}
                  >
                    {zone.shortName}
                  </SvgText>
                </React.Fragment>
              ))}
            </Svg>

            {markers.map((m) => (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`Map marker: ${m.label}`}
                accessibilityState={{
                  selected: selected === m.id,
                }}
                onPress={() => setSelected(m.id)}
                style={({ pressed }) => ({
                  position: "absolute",
                  left: m.x - 22,
                  top: m.y - 22,
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  borderWidth:
                    selected === m.id ? 4 : 3,
                  borderColor:
                    selected === m.id
                      ? "#FFFFFF"
                      : MAP.markerOutline,
                  backgroundColor: m.color,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.7 : 1,
                  boxShadow: "0 3px 8px #142B3B26",
                })}
              >
                <Icon
                  name={m.icon}
                  color={MAP.markerIcon}
                  size={22}
                />
              </Pressable>
            ))}
          </View>
        </View>

        <View
          style={{
            position: "absolute",
            left: 12,
            top: 12,
            backgroundColor: theme.surfaceElevated,
            borderRadius: 8,
            padding: 8,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Text
            style={{
              color: theme.text,
              fontSize: 10,
              fontWeight: "700",
              letterSpacing: 1,
            }}
          >
            FICTIONAL MAP
          </Text>
        </View>

        <View
          style={{
            position: "absolute",
            right: 10,
            top: 10,
            gap: 6,
          }}
        >
          <IconButton
            name="add"
            label="Zoom in"
            onPress={() =>
              setZoom((z) =>
                Math.min(1.6, z + 0.2)
              )
            }
          />

          <IconButton
            name="remove"
            label="Zoom out"
            onPress={() =>
              setZoom((z) =>
                Math.max(0.6, z - 0.2)
              )
            }
          />

          <IconButton
            name="locate-outline"
            label="Recenter map"
            onPress={() => {
              setOffset({ x: 0, y: 0 });
              setZoom(0.8);
            }}
          />
        </View>

        <View
          style={{
            position: "absolute",
            bottom: 10,
            left: 10,
            flexDirection: "row",
            gap: 4,
          }}
        >
          <IconButton
            name="arrow-back"
            label="Pan west"
            onPress={() =>
              setOffset((o) => ({
                ...o,
                x: Math.min(240, o.x + 50),
              }))
            }
          />

          <IconButton
            name="arrow-up"
            label="Pan north"
            onPress={() =>
              setOffset((o) => ({
                ...o,
                y: Math.min(240, o.y + 50),
              }))
            }
          />

          <IconButton
            name="arrow-down"
            label="Pan south"
            onPress={() =>
              setOffset((o) => ({
                ...o,
                y: Math.max(-240, o.y - 50),
              }))
            }
          />

          <IconButton
            name="arrow-forward"
            label="Pan east"
            onPress={() =>
              setOffset((o) => ({
                ...o,
                x: Math.max(-240, o.x - 50),
              }))
            }
          />
        </View>

        <View
          style={{
            position: "absolute",
            bottom: 12,
            right: 12,
            backgroundColor: "#FFFFFF",
            borderColor: "#C5D0D9",
            borderWidth: 1,
            borderRadius: 6,
            paddingHorizontal: 7,
            paddingVertical: 4,
          }}
        >
          <Text
            style={{
              color: MAP.routeOutline,
              fontSize: 11,
              fontWeight: "700",
            }}
          >
            {Math.round(zoom * 100)}%
          </Text>
        </View>
      </View>

      {!preview && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {[...evacuationZones].reverse().map((zone) => (
            <View
              key={zone.id}
              style={[styles.row, { gap: 5 }]}
              accessibilityLabel={`Zone ${zone.id}: ${zone.name}`}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  backgroundColor: zone.fill,
                  borderWidth: 1.5,
                  borderColor: zone.stroke,
                }}
              />
              <Text style={styles.small}>
                <Text style={{ fontWeight: "800" }}>Zone {zone.id}:</Text>{" "}
                {zone.name}
              </Text>
            </View>
          ))}
        </View>
      )}

      {selected && (
        <View
          style={[
            styles.card,
            { borderColor: theme.selectedBorder },
          ]}
        >
          <View style={styles.between}>
            <Text
              style={[
                styles.heading,
                { flex: 1 },
              ]}
            >
              {selected === "fire"
                ? "Oak Valley Wildfire"
                : selected === "home"
                  ? "Your saved home"
                  : selected === "road"
                    ? "Road closure"
                    : shelter?.name}
            </Text>

            <IconButton
              name="close"
              label="Close marker details"
              onPress={() => setSelected(null)}
            />
          </View>

          {selected === "fire" ? (
            <>
              <Badge severity="warning" />

              <Text style={styles.body}>
                4.8 miles away · Active{"\n"}
                Evacuation level: Warning{"\n"}
                Updated 5 minutes ago.
              </Text>

              <Button
                title="View Alert"
                href="/updates/evacuation"
              />

              <Button
                title="Prepare"
                href="/prepare/checklist"
                secondary
              />
            </>
          ) : shelter ? (
            <>
              <Text style={styles.body}>
                {shelter.distanceMiles} miles ·{" "}
                {shelter.availability} ·{" "}
                {shelter.petFriendly
                  ? "Pets welcome"
                  : "No pet facilities"}
              </Text>

              <Button
                title="View Shelter Details"
                href={{
                  pathname:
                    "/prepare/shelter-details",
                  params: { id: shelter.id },
                }}
              />
            </>
          ) : selected === "home" ? (
            <>
              <Text style={styles.body}>
                Your home is in Zone B · Evacuation Warning.
                Prepare essential items and monitor official
                instructions.
              </Text>

              <Button
                title="View Area Status"
                href="/prepare/status"
                secondary
              />
            </>
          ) : (
            <>
              <Text style={styles.body}>
                Oak Valley Road is closed in this scenario.
                Do not use this map for real travel.
              </Text>

              <Button
                title="View Closure Alert"
                href="/updates/road"
                secondary
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}
