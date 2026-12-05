import { ApplicationModel } from "@/models/Application";
import { GroupModel } from "@/models/Group";
import { PolicyModel } from "@/models/Policy";
import { SystemLogModel } from "@/models/SystemLog";
import { UserModel } from "@/models/User";
import { asJson } from "@/lib/http";

export async function getDashboardSummary() {
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);

  const [
    activeUsers,
    totalUsers,
    activeApplications,
    totalApplications,
    groups,
    policies,
    signInEvents,
    recentActivity,
    dailyEvents,
  ] = await Promise.all([
    UserModel.countDocuments({ status: "active" }),
    UserModel.countDocuments(),
    ApplicationModel.countDocuments({ status: "active" }),
    ApplicationModel.countDocuments(),
    GroupModel.countDocuments(),
    PolicyModel.countDocuments({ enabled: true }),
    SystemLogModel.countDocuments({
      eventType: "user.authentication.sso",
      published: { $gte: weekStart },
    }),
    SystemLogModel.find().sort({ published: -1 }).limit(5).lean(),
    SystemLogModel.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          eventType: "user.authentication.sso",
          published: { $gte: weekStart },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$published" } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countsByDay = new Map(dailyEvents.map((event) => [event._id, event.count]));
  const signInTrend = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const key = date.toISOString().slice(0, 10);
    return {
      date: key,
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      count: countsByDay.get(key) ?? 0,
    };
  });

  return {
    metrics: {
      activeUsers,
      totalUsers,
      activeApplications,
      totalApplications,
      mfaEnrollment: 92.4,
      signInEvents,
      groupCount: groups,
      enabledPolicies: policies,
    },
    signInTrend,
    recentActivity: asJson(recentActivity),
  };
}
